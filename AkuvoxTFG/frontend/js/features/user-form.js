function userFormHtml(user = {}, existsInDeviceIds = []) {
  const isEdit = !!user.UserID;
  const nextId = user.UserID || getNextUserId();
  const currentScheduleDisplayID = (user.ScheduleRelay||'').split('-')[0] || '1001';
  const scheduleOpts = state.schedules.map((s) =>
    `<option value="${escapeHtml(s.DisplayID)}" ${currentScheduleDisplayID===String(s.DisplayID)?'selected':''}>${escapeHtml(s.Name)}</option>`
  ).join('');

  // Para crear: marca el dispositivo actual por defecto
  // Para editar: marca los dispositivos donde ya existe el usuario (con badge)
  const deviceChecks = state.devices.map((d) => {
    const alreadyExists = existsInDeviceIds.includes(d.id);
    const defaultChecked = isEdit ? alreadyExists : d.id === state.currentDeviceId;
    const badge = isEdit && alreadyExists
      ? `<span style="font-size:0.7rem;background:var(--primary-dim);color:var(--primary);border-radius:4px;padding:1px 6px;margin-left:4px">ya existe</span>`
      : isEdit
      ? `<span style="font-size:0.7rem;background:var(--bg-3);color:var(--text-dim);border-radius:4px;padding:1px 6px;margin-left:4px">copiar aquí</span>`
      : '';
    return `<label style="display:flex;align-items:center;gap:.5rem;padding:.4rem .6rem;border-radius:5px;cursor:pointer;transition:background 0.15s" onmouseover="this.style.background='var(--bg-3)'" onmouseout="this.style.background=''">
      <input type="checkbox" name="devices" value="${d.id}" ${defaultChecked?'checked':''} style="accent-color:var(--primary);width:auto">
      <span style="font-size:0.85rem;color:var(--text)">${escapeHtml(d.name)}</span>${badge}
    </label>`;
  }).join('');

  const deviceHint = isEdit
    ? 'Dispositivos marcados con <b>ya existe</b> se actualizarán. Los demás recibirán una copia del usuario.'
    : 'Selecciona en qué dispositivos crear este usuario.';

  return `
    <form id="user-form">
      <input type="hidden" name="UserID" value="${escapeHtml(nextId)}">
      <input type="hidden" name="OriginalPIN" value="${escapeHtml(user.PrivatePIN||'')}">
      <div class="form-group">
        <label>Dispositivos *</label>
        <div style="background:var(--bg-3);border:1px solid var(--border-2);border-radius:var(--radius);padding:.4rem .25rem;max-height:140px;overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--border-2) transparent">
          ${deviceChecks}
        </div>
        <span class="muted small">${deviceHint}</span>
      </div>
      <div class="form-group"><label>Nombre *</label><input type="text" name="Name" value="${escapeHtml(user.Name||'')}" required></div>
      <div class="form-group">
        <label>Código de tarjeta</label>
        <div style="display:flex;gap:.5rem;">
          <input type="text" name="CardCode" id="card-input" value="${escapeHtml(user.CardCode||'')}">
          <button type="button" class="btn" id="btn-scan">Escanear</button>
        </div>
      </div>
      <div class="form-group">
        <label>PIN privado</label>
        <div style="display:flex;gap:.5rem;">
          <input type="text" name="PrivatePIN" id="pin-input" value="${escapeHtml(user.PrivatePIN||generatePin())}" readonly style="font-family:'JetBrains Mono',monospace;letter-spacing:0.1em">
          <button type="button" class="btn" id="btn-gen-pin">↻</button>
        </div>
      </div>
      <div class="form-group"><label>Pisos (separados por ;)</label><input type="text" name="LiftFloorNum" value="${escapeHtml(user.LiftFloorNum||'')}" placeholder="1;2;3"></div>
      <div class="form-group">
        <label>Horario asignado</label>
        <select name="ScheduleDisplayID">
          <option value="">— Sin horario —</option>
          ${scheduleOpts}
        </select>
      </div>
      <div style="margin-top:-0.5rem;margin-bottom:1rem">
        <button type="button" id="btn-goto-schedule" class="btn small" style="color:var(--primary);border-color:var(--primary);background:var(--primary-dim)">+ Crear nuevo horario</button>
        <span class="muted small" style="margin-left:0.5rem">Si no existe el que necesitas</span>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn primary">Guardar</button>
      </div>
    </form>`;
}

function wireUserForm(isEdit = false) {
  const form = document.getElementById('user-form');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const selectedDevices = [...form.querySelectorAll('[name="devices"]:checked')].map(c => parseInt(c.value, 10));
    if (!selectedDevices.length) { toast('Selecciona al menos un dispositivo', 'error'); return; }

    const name = form.querySelector('[name="Name"]').value.trim();
    if (!name) { toast('El nombre es obligatorio', 'error'); return; }
    if (name.length < 2) { toast('El nombre debe tener al menos 2 caracteres', 'error'); return; }
    if (name.length > 32) { toast('El nombre no puede superar 32 caracteres (límite del dispositivo)', 'error'); return; }
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$/.test(name)) { toast('El nombre solo puede contener letras y espacios', 'error'); return; }

    const pin = form.querySelector('[name="PrivatePIN"]').value;
    if (!/^\d{4,8}$/.test(pin)) { toast('El PIN debe tener entre 4 y 8 dígitos numéricos', 'error'); return; }

    const cardCode = form.querySelector('[name="CardCode"]').value.trim();
    if (cardCode && !/^[0-9A-Fa-f]{6,14}$/.test(cardCode)) { toast('El código de tarjeta no es válido (formato hexadecimal)', 'error'); return; }

    const floors = form.querySelector('[name="LiftFloorNum"]').value.trim();
    if (floors && !/^\d+(;\d+)*$/.test(floors)) { toast('Los pisos deben ser números separados por ; (ej: 1;2;3)', 'error'); return; }

    const duplicatePIN = state.users.find((u) =>
      u.PrivatePIN === pin && String(u.UserID||u.ID) !== form.querySelector('[name="UserID"]').value
    );
    if (duplicatePIN) { toast(`El PIN ya lo usa "${duplicatePIN.Name}" — genera uno nuevo`, 'error'); return; }

    const duplicateCard = cardCode && state.users.find((u) =>
      u.CardCode && u.CardCode.toLowerCase() === cardCode.toLowerCase() &&
      String(u.UserID||u.ID) !== form.querySelector('[name="UserID"]').value
    );
    if (duplicateCard) { toast(`La tarjeta ya está asignada a "${duplicateCard.Name}"`, 'error'); return; }

    const scheduleDisplayID = form.querySelector('[name="ScheduleDisplayID"]').value || '';

    const baseUser = {
      Name:      form.querySelector('[name="Name"]').value,
      CardCode:  form.querySelector('[name="CardCode"]').value || '',
      PrivatePIN: pin,
      LiftFloorNum: form.querySelector('[name="LiftFloorNum"]').value || '',
      Type: '0', WebRelay: '1',
      ScheduleRelay: scheduleDisplayID ? `${scheduleDisplayID}-1` : '1001-1',
      ScheduleSRelay: '', RelayScheduleActivationPermission: '1', LockDownByPass: '-1',
    };

    try {
      if (isEdit) {
        let updated = 0, copied = 0, fail = 0;
        for (const devId of selectedDevices) {
          try {
            const r = await api.users.list(devId);
            const devUsers = r.users || [];
            // Buscar por el PIN ORIGINAL (antes de que el usuario lo cambiara con el botón de generar)
            const originalPIN = form.querySelector('[name="OriginalPIN"]').value;
            const searchPIN = originalPIN || baseUser.PrivatePIN;
            const existing = devUsers.find(u => u.PrivatePIN && u.PrivatePIN === searchPIN);

            // Resolver el horario correcto para este dispositivo destino
            const destScheduleDisplayID = await ensureScheduleInDevice(scheduleDisplayID, did(), devId);
            const scheduleRelay = destScheduleDisplayID ? `${destScheduleDisplayID}-1` : '1001-1';

            if (existing) {
              const internalId = existing.ID || existing.UserID;
              const user = { ...baseUser, ScheduleRelay: scheduleRelay, UserID: String(existing.UserID || existing.ID), ID: String(internalId) };
              await api.users.update(devId, String(existing.UserID || existing.ID), user);
              updated++;
            } else {
              const nextId = await getNextUserIdForDevice(devId);
              const user = { ...baseUser, ScheduleRelay: scheduleRelay, UserID: nextId, ID: nextId };
              await api.users.add(devId, user);
              copied++;
            }
          } catch (err) {
            console.error(`Error en dispositivo ${devId}:`, err);
            fail++;
          }
        }
        const parts = [];
        if (updated) parts.push(`${updated} actualizado(s)`);
        if (copied)  parts.push(`${copied} copiado(s) a nuevo dispositivo`);
        if (fail)    parts.push(`${fail} error(es)`);
        toast(parts.join(' · '));
      } else {
        let ok = 0, fail = 0;
        for (const devId of selectedDevices) {
          try {
            // Resolver horario para este dispositivo destino
            const destScheduleDisplayID = await ensureScheduleInDevice(scheduleDisplayID, did(), devId);
            const scheduleRelay = destScheduleDisplayID ? `${destScheduleDisplayID}-1` : '1001-1';
            const nextId = await getNextUserIdForDevice(devId);
            const user = { ...baseUser, ScheduleRelay: scheduleRelay, UserID: nextId, ID: nextId };
            await api.users.add(devId, user);
            ok++;
          } catch (err) {
            console.error(`Error creando usuario en dispositivo ${devId}:`, err);
            fail++;
          }
        }
        toast(`Usuario creado en ${ok} dispositivo(s)${fail > 0 ? ' · ' + fail + ' errores' : ''}`);
      }
      closeModal(); loadUsers();
    } catch (err) { toast('Error: ' + err.message, 'error'); }
  });

  document.getElementById('btn-goto-schedule').addEventListener('click', goCreateSchedule);
  document.getElementById('btn-gen-pin').addEventListener('click', () => {
    document.getElementById('pin-input').value = generatePin();
  });
  document.getElementById('btn-scan').addEventListener('click', async () => {
    try {
      toast('Acerca una tarjeta al lector…');
      const r = await api.users.scan(did());
      document.getElementById('card-input').value = r.rf_code || '';
      toast('Tarjeta leída: ' + r.rf_code);
    } catch (e) { toast('Error escaneando: ' + e.message, 'error'); }
  });
}

function newUser()    { if (!requireDevice()) return; openModal('Nuevo usuario', userFormHtml()); wireUserForm(false); }
async function editUser(id) {
  const u = state.users.find((x) => String(x.UserID||x.ID) === String(id));
  if (!u) return;

  // Usar el mapa ya construido en background — instantáneo y correcto
  const existsInDeviceIds = u.PrivatePIN
    ? (state.userDeviceMap.get(u.PrivatePIN) || [state.currentDeviceId])
    : [state.currentDeviceId];

  openModal('Editar usuario', userFormHtml(u, existsInDeviceIds));
  wireUserForm(true);
}
async function deleteUser(internalId, displayId) {
  const u = state.users.find((x) => String(x.ID) === String(internalId));
  if (!u) return;

  // Mostrar el modal INMEDIATAMENTE con todos los dispositivos conocidos.
  // El dispositivo actual va marcado por defecto; el resto desmarcados.
  // Al confirmar, intentamos borrar en cada dispositivo seleccionado buscando
  // el usuario por PIN — si no existe en alguno, simplemente lo saltamos.
  const checksHtml = state.devices.map((d) =>
    `<label style="display:flex;align-items:center;gap:.5rem;padding:.4rem .6rem;border-radius:5px;cursor:pointer;transition:background 0.15s" onmouseover="this.style.background='var(--bg-3)'" onmouseout="this.style.background=''">
      <input type="checkbox" name="del-devices" value="${d.id}" ${d.id === state.currentDeviceId ? 'checked' : ''} style="accent-color:#f87171;width:auto">
      <span style="font-size:0.85rem;color:var(--text)">${escapeHtml(d.name)}</span>
    </label>`
  ).join('');

  openModal(`Borrar usuario "${escapeHtml(displayId)}"`, `
    <div style="margin-bottom:1rem;color:var(--text-dim);font-size:0.9rem">
      Selecciona de qué dispositivos quieres eliminar este usuario:
    </div>
    <div style="background:var(--bg-3);border:1px solid var(--border-2);border-radius:var(--radius);padding:.4rem .25rem;margin-bottom:1.25rem">
      ${checksHtml}
    </div>
    <div class="modal-footer">
      <button type="button" class="btn" onclick="closeModal()">Cancelar</button>
      <button type="button" class="btn danger" id="btn-confirm-delete">Borrar</button>
    </div>
  `);

  document.getElementById('btn-confirm-delete').addEventListener('click', async () => {
    const selectedDevIds = [...document.querySelectorAll('[name="del-devices"]:checked')]
      .map(c => parseInt(c.value, 10));
    if (!selectedDevIds.length) { toast('Selecciona al menos un dispositivo', 'error'); return; }

    closeModal();
    let ok = 0, skipped = 0, fail = 0;

    for (const devId of selectedDevIds) {
      try {
        // Buscar el ID interno del usuario en este dispositivo concreto (por PIN)
        const r = await api.users.list(devId);
        const found = (r.users || []).find(x => x.PrivatePIN && x.PrivatePIN === u.PrivatePIN);
        if (!found) { skipped++; continue; }
        await api.users.delete(devId, [String(found.ID || found.UserID)]);
        ok++;
      } catch (e) {
        console.error(`Error borrando en dispositivo ${devId}:`, e);
        fail++;
      }
    }

    const parts = [];
    if (ok)      parts.push(`Borrado en ${ok} dispositivo(s)`);
    if (skipped) parts.push(`${skipped} no encontrado(s)`);
    if (fail)    parts.push(`${fail} error(es)`);
    toast(parts.join(' · '), fail > 0 ? 'error' : 'success');
    loadUsers();
  });
}

$('#btn-new-user').addEventListener('click', newUser);
$('#btn-refresh-users').addEventListener('click', () => { $('#users-toolbar')?.remove(); loadUsers(); });

