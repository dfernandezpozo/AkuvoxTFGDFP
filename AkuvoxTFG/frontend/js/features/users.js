// ============================================================
// USERS
// ============================================================
/**
 * @function loadUsers
 * @description Carga los usuarios del dispositivo activo desde el backend y los renderiza.
 *              También dispara buildUserDeviceMap() en segundo plano para actualizar
 *              la columna "Dispositivos" sin bloquear la carga principal.
 */
async function loadUsers() {
  if (!requireDevice()) return;
  try {
    const sr = await api.schedules.list(did()).catch(() => ({ schedules: [] }));
    state.schedules = sr.schedules || [];
    const r = await api.users.list(did());
    state.users = r.users || [];
    state.usersFiltered = [...state.users];
    state.usersPage = 1;
    renderUsersPanel();
    // Construir el mapa PIN→dispositivos en background (sin bloquear la tabla)
    buildUserDeviceMap();
  } catch (e) {
    $('#users-table').innerHTML = `<p class="muted">Error: ${escapeHtml(e.message)}</p>`;
  }
}

// Consulta todos los dispositivos en paralelo (con timeout de 8s cada uno)
// y construye state.userDeviceMap: PIN → [devId, ...]
/**
 * @function buildUserDeviceMap
 * @description Consulta todos los dispositivos en paralelo y construye un mapa
 *              PIN → [devId, ...] para saber en qué dispositivos existe cada usuario.
 *              Este mapa es usado por toggleRelay() para propagar cambios de acceso.
 *
 * @updates {Map} state.userDeviceMap  Clave: PrivatePIN, Valor: array de device IDs
 */
async function buildUserDeviceMap() {
  const map = new Map();
  await Promise.all(state.devices.map(async (d) => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const r = await api.users.list(d.id).finally(() => clearTimeout(timer));
      for (const u of r.users || []) {
        if (!u.PrivatePIN) continue;
        if (!map.has(u.PrivatePIN)) map.set(u.PrivatePIN, []);
        map.get(u.PrivatePIN).push(d.id);
      }
    } catch { /* dispositivo no accesible, ignorar */ }
  }));
  state.userDeviceMap = map;
  // Re-renderizar la tabla para mostrar la columna Dispositivos actualizada
  renderUsersTable();
}

function renderUsersPanel() {
  const container = $('#users-table');
  if (!$('#users-toolbar')) {
    const toolbar = document.createElement('div');
    toolbar.id = 'users-toolbar';
    toolbar.className = 'users-toolbar';
    toolbar.innerHTML = `
      <input type="text" id="user-search" placeholder="Buscar por ID, nombre o tarjeta…" class="search-input">
      <div class="actions">
        <div class="btn-group" style="position:relative">
          <button class="btn" id="btn-io-toggle">↕ Importar / Exportar ▾</button>
          <div id="btn-io-menu" style="display:none;position:absolute;top:calc(100% + 4px);right:0;background:var(--bg-card);border:1px solid var(--border-2);border-radius:var(--radius);z-index:200;min-width:160px;overflow:hidden">
            <label style="display:flex;align-items:center;gap:.5rem;padding:.55rem .9rem;cursor:pointer;font-size:0.82rem;color:var(--text);transition:background 0.15s" onmouseover="this.style.background='var(--bg-3)'" onmouseout="this.style.background=''">↑ Importar JSON<input type="file" accept=".json" style="display:none" id="import-file-input"></label>
            <label style="display:flex;align-items:center;gap:.5rem;padding:.55rem .9rem;cursor:pointer;font-size:0.82rem;color:var(--text);transition:background 0.15s;border-top:1px solid var(--border)" onmouseover="this.style.background='var(--bg-3)'" onmouseout="this.style.background=''">↑ Importar CSV<input type="file" accept=".csv" style="display:none" id="import-csv-input"></label>
            <div style="border-top:1px solid var(--border);padding:.55rem .9rem;cursor:pointer;font-size:0.82rem;color:var(--text);transition:background 0.15s" id="btn-export-users" onmouseover="this.style.background='var(--bg-3)'" onmouseout="this.style.background=''">↓ Exportar JSON</div>
            <div style="border-top:1px solid var(--border);padding:.55rem .9rem;cursor:pointer;font-size:0.82rem;color:var(--text);transition:background 0.15s" id="btn-export-users-csv" onmouseover="this.style.background='var(--bg-3)'" onmouseout="this.style.background=''">↓ Exportar CSV</div>
          </div>
        </div>
      </div>`;
    container.parentNode.insertBefore(toolbar, container);
    $('#user-search').addEventListener('input', () => {
      const q = $('#user-search').value.toLowerCase().trim();
      state.usersFiltered = q
        ? state.users.filter((u) => {
            const id = (u.UserID||u.ID||'').toString();
            // ID: coincidencia exacta
            if (id === q) return true;
            // Nombre: coincidencia parcial
            if ((u.Name||'').toLowerCase().includes(q)) return true;
            // Tarjeta: coincidencia parcial solo si la búsqueda parece un código hex (>3 chars sin espacios)
            if (q.length > 3 && (u.CardCode||'').toLowerCase().includes(q)) return true;
            return false;
          })
        : [...state.users];
      state.usersPage = 1;
      renderUsersTable();
    });
    const ioToggle = $('#btn-io-toggle');
    const ioMenu   = $('#btn-io-menu');
    ioToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      ioMenu.style.display = ioMenu.style.display === 'none' ? 'block' : 'none';
    });
    document.addEventListener('click', () => { ioMenu.style.display = 'none'; });
    $('#btn-export-users').addEventListener('click', exportUsers);
    $('#btn-export-users-csv').addEventListener('click', exportUsersCSV);
    $('#import-file-input').addEventListener('change', (e) => importUsers(e.target.files[0]));
    $('#import-csv-input').addEventListener('change', (e) => importUsersCSV(e.target.files[0]));
  }
  renderUsersTable();
}

function setUsersPage(p) { state.usersPage = p; renderUsersTable(); }

function renderUsersTable() {
  const scheduleMap    = Object.fromEntries(state.schedules.map((s) => [String(s.DisplayID), s.Name]));
  const scheduleMapById = Object.fromEntries(state.schedules.map((s) => [String(s.ID), s.Name]));
  const getScheduleName = (sr) => {
    if (!sr) return '—';
    const key = sr.split('-')[0];
    return scheduleMap[key] || scheduleMapById[key] || sr;
  };
  const container = $('#users-table');
  const { items, page, pages, total } = paginate(state.usersFiltered, state.usersPage);

  if (!items.length) { container.innerHTML = '<p class="muted" style="margin-top:.5rem">No hay usuarios que coincidan.</p>'; return; }

  const rows = items.map((u) => {
    const relayActive = u.ScheduleRelay !== '1002-1' && u.RelayScheduleActivationPermission !== '0';

    // Columna dispositivos: usar el map si ya está listo, si no mostrar spinner
    const devIds = u.PrivatePIN ? (state.userDeviceMap.get(u.PrivatePIN) || null) : null;
    let devBadges;
    if (devIds === null) {
      devBadges = `<span class="muted small">…</span>`;
    } else {
      devBadges = `<div style="display:flex;flex-wrap:wrap;gap:3px;align-items:center">` +
        (devIds.map(id => {
          const d = state.devices.find(x => x.id === id);
          return `<span style="font-size:0.68rem;padding:1px 5px;border-radius:4px;background:var(--bg-3);color:var(--text-dim);border:1px solid var(--border);white-space:nowrap;line-height:1.6">${escapeHtml(d?.name || id)}</span>`;
        }).join('') || '<span class="muted small">—</span>') +
        `</div>`;
    }

    return `<tr>
      <td>${escapeHtml(u.UserID || u.ID)}</td>
      <td>${escapeHtml(u.Name)}</td>
      <td><code>${escapeHtml(u.CardCode || '—')}</code></td>
      <td>${escapeHtml(u.LiftFloorNum || '—')}</td>
      <td>${escapeHtml(u.WebRelay || '—')}</td>
      <td>${getScheduleName(u.ScheduleRelay)}</td>
      <td>${devBadges}</td>
      <td>
        <label class="toggle" title="${relayActive?'Acceso activo':'Acceso inactivo'}">
          <input type="checkbox" ${relayActive?'checked':''} onchange="toggleRelay('${escapeHtml(u.ID)}','${escapeHtml(u.UserID||u.ID)}',this.checked)">
          <span class="toggle-slider"></span>
        </label>
      </td>
      <td>
        <button class="btn small" onclick="editUser('${escapeHtml(u.UserID||u.ID)}')">Editar</button>
        <button class="btn small danger" onclick="deleteUser('${escapeHtml(u.ID)}','${escapeHtml(u.UserID||u.ID)}')">Borrar</button>
      </td>
    </tr>`;
  }).join('');

  container.innerHTML = `
    <div class="table-wrap"><table>
      <thead><tr><th>ID</th><th>Nombre</th><th>Tarjeta</th><th>Pisos</th><th>Relay</th><th>Horario</th><th>Dispositivos</th><th>Acceso</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <div class="pagination" id="users-pagination"></div>`;
  renderPagination('users-pagination', page, pages, total, 'setUsersPage');
}

/**
 * @function toggleRelay
 * @description Activa o desactiva el acceso de un usuario.
 *              Actualiza el dispositivo activo y propaga el cambio a todos los demás
 *              dispositivos donde el usuario existe (identificado por su PrivatePIN).
 *              Los dispositivos no accesibles se ignoran silenciosamente.
 *
 * @param {string}  internalId  ID interno del usuario en el firmware (campo ID)
 * @param {string}  displayId   UserID visible del usuario
 * @param {boolean} active      true = activar acceso, false = desactivar
 */
async function toggleRelay(internalId, displayId, active) {
  try {
    const u = state.users.find((x) => String(x.ID) === String(internalId));
    if (!u) return;
    const scheduleRelay = active ? '1001-1' : '1002-1';
    const baseItem = {
      UserID: String(u.UserID||u.ID), Name: u.Name,
      CardCode: u.CardCode||'', PrivatePIN: u.PrivatePIN||'',
      LiftFloorNum: u.LiftFloorNum||'1', Type: u.Type||'0', WebRelay: u.WebRelay||'1',
      ScheduleRelay: scheduleRelay, ScheduleSRelay: '', LockDownByPass: '-1',
      RelayScheduleActivationPermission: active ? '1' : '0',
    };

    // Actualizar en el dispositivo actual
    await api.users.update(did(), u.UserID||u.ID, { ...baseItem, ID: internalId });

    // Propagar a los demás dispositivos donde el usuario también existe (por PIN)
    const otherDevIds = (state.userDeviceMap?.get(u.PrivatePIN) || []).filter(id => id !== did());
    await Promise.allSettled(otherDevIds.map(async (devId) => {
      try {
        // Buscar el ID interno del usuario en ese dispositivo
        const r = await api.users.list(devId);
        const match = (r.users || []).find(x => x.PrivatePIN === u.PrivatePIN);
        if (match) {
          await api.users.update(devId, match.UserID||match.ID, {
            ...baseItem, ID: String(match.ID), UserID: String(match.UserID||match.ID),
          });
        }
      } catch { /* dispositivo no accesible, ignorar */ }
    }));

    u.RelayScheduleActivationPermission = active ? '1' : '0';
    u.ScheduleRelay = scheduleRelay;
    toast(`Acceso ${active?'activado':'desactivado'} para ${u.Name}`);
  } catch (e) { toast('Error: ' + e.message, 'error'); loadUsers(); }
}

/**
 * @function generatePin
 * @description Genera un PIN numérico de 6 dígitos que no esté en uso por otro usuario.
 *              Hace hasta 1000 intentos antes de rendirse para evitar bucles infinitos.
 *
 * @returns {string} PIN único de 6 dígitos
 */
function generatePin() {
  const usedPins = new Set(state.users.map((u) => u.PrivatePIN).filter(Boolean));
  let pin, attempts = 0;
  do { pin = String(Math.floor(100000 + Math.random() * 900000)); attempts++; }
  while (usedPins.has(pin) && attempts < 1000);
  return pin;
}

function getNextUserId() {
  if (!state.users.length) return '1';
  return String(Math.max(...state.users.map((u) => parseInt(u.UserID||u.ID)||0)) + 1);
}

