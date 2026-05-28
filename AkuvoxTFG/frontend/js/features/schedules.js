// ============================================================
// SCHEDULES
// ============================================================
const DAYS = [['mon','Lun'],['tue','Mar'],['wed','Mié'],['thu','Jue'],['fri','Vie'],['sat','Sáb'],['sun','Dom']];

function akuvoxDaysToArray(s) {
  const map = {Mon:'mon',Tue:'tue',Wed:'wed',Thur:'thu',Fri:'fri',Sat:'sat',Sun:'sun'};
  return Object.entries(map).filter(([k]) => s[k]==='1').map(([,v]) => v);
}

async function loadSchedules() {
  if (!requireDevice()) return;
  $('#schedules-device-name').textContent = `· ${currentDevice()?.name||''}`;
  try {
    const r = await api.schedules.list(did());
    state.schedules = r.schedules || [];
    state.schedulesPage = 1;
    renderSchedules();
  } catch (e) { $('#schedules-list').innerHTML = `<p class="muted">Error: ${escapeHtml(e.message)}</p>`; }
}

function renderSchedules() {
  if (!state.schedules.length) { $('#schedules-list').innerHTML = '<p class="muted">No hay horarios.</p>'; return; }
  const SCHED_PAGE = 8;
  const total = state.schedules.length;
  const pages = Math.ceil(total / SCHED_PAGE) || 1;
  const p     = Math.min(Math.max(state.schedulesPage || 1, 1), pages);
  const items = state.schedules.slice((p-1)*SCHED_PAGE, p*SCHED_PAGE);

  const container = $('#schedules-list');
  container.style.maxHeight = '520px';
  container.style.overflowY = 'auto';
  container.style.scrollbarWidth = 'thin';

  container.innerHTML = items.map((s) => {
    const days     = akuvoxDaysToArray(s);
    const isSystem = s.Name === 'Always' || s.Name === 'Never';
    const typeLabel = s.Type==='0' ? 'Por fecha' : s.Type==='1' ? 'Semanal' : 'Diario';
    return `
    <div class="schedule-card">
      <h3>${escapeHtml(s.Name)} <span class="muted small">#${escapeHtml(s.DisplayID)}</span></h3>
      <div class="time">${escapeHtml(s.TimeStart)} — ${escapeHtml(s.TimeEnd)}</div>
      <div class="desc">${typeLabel}${s.DateStart?' · '+escapeHtml(s.DateStart.slice(0,4)+'-'+s.DateStart.slice(4,6)+'-'+s.DateStart.slice(6,8))+' → '+escapeHtml(s.DateEnd.slice(0,4)+'-'+s.DateEnd.slice(4,6)+'-'+s.DateEnd.slice(6,8)):''}</div>
      <div class="days">${DAYS.map(([k,label])=>`<span class="day-chip ${days.includes(k)?'active':''}">${label}</span>`).join('')}</div>
      <div class="actions">
        <button class="btn small" onclick="editSchedule('${escapeHtml(s.ID)}')">Editar</button>
        ${!isSystem?`<button class="btn small danger" onclick="deleteSchedule('${escapeHtml(s.ID)}')">Borrar</button>`:'<span class="badge type">Sistema</span>'}
      </div>
    </div>`;
  }).join('');

  let paginationEl = $('#schedules-pagination');
  if (!paginationEl) {
    paginationEl = document.createElement('div');
    paginationEl.id = 'schedules-pagination';
    paginationEl.className = 'pagination';
    paginationEl.style.marginTop = '1rem';
    $('#schedules-list').parentNode.appendChild(paginationEl);
  }
  renderPagination('schedules-pagination', p, pages, total, 'setSchedulesPage');
}

function scheduleFormHtml(s = {}) {
  const days = s.ID ? akuvoxDaysToArray(s) : [];
  const currentType = s.Type !== undefined ? String(s.Type) : '2';
  // El firmware devuelve fechas como YYYYMMDD (sin guiones).
  // Los inputs[type=date] necesitan YYYY-MM-DD, así que convertimos.
  function toInputDate(d) {
    if (!d || d.length !== 8) return d || '';
    return d.slice(0,4) + '-' + d.slice(4,6) + '-' + d.slice(6,8);
  }
  const dateStartVal = toInputDate(s.DateStart || '');
  const dateEndVal   = toInputDate(s.DateEnd   || '');
  return `
    <form id="schedule-form">
      <div class="form-group"><label>Nombre *</label><input type="text" name="name" value="${escapeHtml(s.Name||'')}" required></div>
      <div class="form-group">
        <label>Tipo de horario</label>
        <select name="type" id="schedule-type" onchange="toggleScheduleMode(this.value)">
          <option value="2" ${currentType==='2'?'selected':''}>Diario — todos los días</option>
          <option value="1" ${currentType==='1'?'selected':''}>Semanal — días de la semana</option>
          <option value="0" ${currentType==='0'?'selected':''}>Por fecha — rango de fechas</option>
        </select>
      </div>
      <div id="days-section" class="form-group" style="${currentType!=='3'&&currentType!=='1'?'display:none':''}">
        <label>Días de la semana</label>
        <div class="checkbox-group">${DAYS.map(([k,label])=>`<label><input type="checkbox" name="days" value="${k}" ${days.includes(k)?'checked':''}> ${label}</label>`).join('')}</div>
      </div>
      <div id="date-section" class="form-row" style="${currentType!=='1'?'display:none':''}">
        <div class="form-group" style="flex:1"><label>Fecha inicio</label><input type="date" name="date_start" value="${escapeHtml(dateStartVal)}" class="dp-skip dp-initialized" style="display:block;background:var(--input-bg,#1e2a35);color:var(--text,#e0e6ed);border:1px solid var(--border,#2e3d4f);border-radius:6px;padding:8px 10px;font-size:14px;width:100%;box-sizing:border-box"></div>
        <div class="form-group" style="flex:1"><label>Fecha fin</label><input type="date" name="date_end" value="${escapeHtml(dateEndVal)}" class="dp-skip dp-initialized" style="display:block;background:var(--input-bg,#1e2a35);color:var(--text,#e0e6ed);border:1px solid var(--border,#2e3d4f);border-radius:6px;padding:8px 10px;font-size:14px;width:100%;box-sizing:border-box"></div>
      </div>
      <div class="form-row">
        <div class="form-group" style="flex:1"><label>Hora inicio *</label><input type="time" name="time_start" value="${escapeHtml(s.TimeStart||'08:00')}" required></div>
        <div class="form-group" style="flex:1"><label>Hora fin *</label><input type="time" name="time_end" value="${escapeHtml(s.TimeEnd||'20:00')}" required></div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn" onclick="closeModal()">Cancelar</button>
        <button type="submit" class="btn primary">Guardar</button>
      </div>
    </form>`;
}

function toggleScheduleMode(val) {
  const container = $('#schedule-modal-body')?.querySelector('#days-section') ? $('#schedule-modal-body') : document;
  container.querySelector('#days-section').style.display = (val==='1'||val==='0') ? '' : 'none';
  container.querySelector('#date-section').style.display = val==='0' ? '' : 'none';
}

function wireScheduleForm(scheduleId) {
  const form = document.getElementById('schedule-form');

  // Los inputs de fecha usan el picker nativo del browser (dp-initialized los excluye
  // del datepicker custom). El valor ya viene en el atributo value del HTML.

  // Cuando cambia fecha inicio, si fecha fin es anterior la corregimos
  const dateStartEl = form.querySelector('[name="date_start"]');
  const dateEndEl   = form.querySelector('[name="date_end"]');
  if (dateStartEl && dateEndEl) {
    dateStartEl.addEventListener('change', () => {
      if (dateEndEl.value && dateEndEl.value < dateStartEl.value) {
        dateEndEl.value = dateStartEl.value;
        const display = dateEndEl.closest('.dp-wrapper')?.querySelector('.dp-display');
        if (display) {
          const [y, m, d] = dateStartEl.value.split('-');
          display.textContent = `${d}/${m}/${y}`;
        }
      }
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    // Leer TODOS los valores directamente del DOM para evitar colisiones de FormData
    // cuando hay múltiples forms en el DOM con los mismos nombres de campo.
    const typeEl      = form.querySelector('[name="type"]');
    const nameEl      = form.querySelector('[name="name"]');
    const timeStartEl = form.querySelector('[name="time_start"]');
    const timeEndEl   = form.querySelector('[name="time_end"]');
    const dateStartEl = form.querySelector('[name="date_start"]');
    const dateEndEl   = form.querySelector('[name="date_end"]');
    const dayEls      = form.querySelectorAll('[name="days"]:checked');

    const type       = typeEl      ? typeEl.value      : '2';
    const date_start = dateStartEl ? dateStartEl.value : '';
    const date_end   = dateEndEl   ? dateEndEl.value   : '';

    // Validar fechas si es tipo "por fecha"
    if (type === '0') {
      if (!date_start) { toast('La fecha de inicio es obligatoria', 'error'); return; }
      if (!date_end)   { toast('La fecha de fin es obligatoria', 'error'); return; }
      if (date_end < date_start) { toast('La fecha de fin no puede ser anterior a la de inicio', 'error'); return; }
    }

    const scheduleName = nameEl ? nameEl.value : '';
    if (scheduleName.length > 63) { toast('El nombre del horario no puede superar 63 caracteres', 'error'); return; }
    const payload = {
      name: scheduleName, type,
      days:       (type==='1'||type==='0') ? Array.from(dayEls).map(el => el.value) : [],
      date_start: type==='0' ? date_start : '',
      date_end:   type==='0' ? date_end   : '',
      time_start: timeStartEl ? timeStartEl.value : '',
      time_end:   timeEndEl   ? timeEndEl.value   : '',
    };
    try {
      if (scheduleId) {
        await api.schedules.update(did(), scheduleId, payload);
        // Propagar el cambio a todos los demás dispositivos que tengan
        // un horario con el mismo nombre.
        const otherDevs = state.devices.filter(d => d.id !== did());
        await Promise.allSettled(otherDevs.map(async (d) => {
          try {
            const r = await api.schedules.list(d.id);
            const match = (r.schedules || []).find(s => s.Name === payload.name);
            if (match) await api.schedules.update(d.id, match.ID, payload);
          } catch (e) { console.warn(`No se pudo sincronizar horario en dispositivo ${d.id}:`, e); }
        }));
        toast('Horario actualizado y sincronizado');
      } else {
        await api.schedules.create(did(), payload);
        toast('Horario creado');
      }
      closeModal(); loadSchedules();
    } catch (err) { toast('Error: ' + (err.message || err.detail || JSON.stringify(err)), 'error'); }
  });
}

function goCreateSchedule() {
  const scheduleModal = $('#schedule-modal');
  $('#schedule-modal-body').innerHTML = scheduleFormHtml();
  scheduleModal.classList.remove('hidden');
  // No tocamos document.body.style.overflow aquí porque el modal de usuario ya lo gestiona

  const close = () => {
    scheduleModal.classList.add('hidden');
    // Solo restauramos overflow si el modal principal también está cerrado
    if ($('#modal').classList.contains('hidden')) {
      document.body.style.overflow = '';
    }
  };

  $('#schedule-modal-close').addEventListener('click', close, { once: true });
  scheduleModal.addEventListener('click', (e) => { if (e.target.id==='schedule-modal') close(); }, { once: true });

  $('#schedule-modal-body').querySelector('#schedule-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = $('#schedule-modal-body').querySelector('#schedule-form');
    // Leer TODOS los valores del DOM directamente — igual que en wireScheduleForm
    const typeEl      = form.querySelector('[name="type"]');
    const nameEl      = form.querySelector('[name="name"]');
    const timeStartEl = form.querySelector('[name="time_start"]');
    const timeEndEl   = form.querySelector('[name="time_end"]');
    const dateStartEl = form.querySelector('[name="date_start"]');
    const dateEndEl   = form.querySelector('[name="date_end"]');
    const dayEls      = form.querySelectorAll('[name="days"]:checked');

    const type       = typeEl      ? typeEl.value      : '2';
    const date_start = dateStartEl ? dateStartEl.value : '';
    const date_end   = dateEndEl   ? dateEndEl.value   : '';

    if (type === '0') {
      if (!date_start) { toast('La fecha de inicio es obligatoria', 'error'); return; }
      if (!date_end)   { toast('La fecha de fin es obligatoria', 'error'); return; }
      if (date_end < date_start) { toast('La fecha de fin no puede ser anterior a la de inicio', 'error'); return; }
    }

    const scheduleName = nameEl ? nameEl.value : '';
    if (scheduleName.length > 63) { toast('El nombre del horario no puede superar 63 caracteres', 'error'); return; }
    const payload = {
      name: scheduleName, type,
      days:       (type==='1'||type==='0') ? Array.from(dayEls).map(el => el.value) : [],
      date_start: type==='0' ? date_start : '',
      date_end:   type==='0' ? date_end   : '',
      time_start: timeStartEl ? timeStartEl.value : '',
      time_end:   timeEndEl   ? timeEndEl.value   : '',
    };
    try {
      await api.schedules.create(did(), payload);
      toast('Horario creado');
      close();
      // Refrescar lista de horarios y actualizar el select del modal de usuario
      const r = await api.schedules.list(did());
      state.schedules = r.schedules || [];
      const sel = $('#modal-body')?.querySelector('[name="ScheduleDisplayID"]');
      if (sel) {
        const newSched = state.schedules.find((s) => s.Name === payload.name);
        sel.innerHTML = '<option value="">— Sin horario —</option>' +
          state.schedules.map((s) =>
            `<option value="${s.DisplayID}" ${newSched && String(s.DisplayID) === String(newSched.DisplayID) ? 'selected' : ''}>${s.Name}</option>`
          ).join('');
      }
    } catch (err) { toast('Error: ' + (err.message || err.detail || JSON.stringify(err)), 'error'); }
  });
}

function newSchedule()    { if (!requireDevice()) return; openModal('Nuevo horario', scheduleFormHtml()); wireScheduleForm(null); }
function setSchedulesPage(p) { state.schedulesPage = p; renderSchedules(); }
function editSchedule(id) {
  const s = state.schedules.find((x) => String(x.ID)===String(id));
  if (!s) return;
  openModal('Editar horario', scheduleFormHtml(s));
  wireScheduleForm(id);
}
async function deleteSchedule(id) {
  const ok = await showConfirm('¿Borrar este horario?');
  if (!ok) return;
  try {
    await api.schedules.delete(did(), id);
    toast('Horario borrado');
    const currentPage = state.schedulesPage;
    await loadSchedules();
    state.schedulesPage = currentPage;
    renderSchedules();
  }
  catch (e) { toast('Error: ' + e.message, 'error'); }
}
$('#btn-new-schedule').addEventListener('click', newSchedule);

