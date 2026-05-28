// ============================================================
// LOGS — PUERTAS
// ============================================================
async function loadDoors() {
  if (!requireDevice()) return;

  // Feedback visual inmediato en el botón
  const refreshBtn = $('#btn-refresh-doors');
  if (refreshBtn) {
    refreshBtn.textContent = '↺ Cargando…';
    refreshBtn.disabled = true;
  }

  // Eliminar filtros existentes para recrearlos frescos
  $('#doors-filters')?.remove();

  const panel   = $('#view-logs .panel');
  const tableEl = $('#doors-table');
  const filters = document.createElement('div');
  filters.id = 'doors-filters';
  filters.className = 'logs-filters';
  filters.innerHTML = `
    <div class="logs-filters-title">Filtros</div>
    <div class="logs-filters-row">
      <div class="logs-filter-group">
        <label>Tipo</label>
        <select id="door-filter-type">
          <option value="">Todos</option>
          <option value="Card">Tarjeta</option>
          <option value="PIN">PIN</option>
          <option value="Public">Público</option>
          <option value="Face">Cara</option>
        </select>
      </div>
      <div class="logs-filter-group">
        <label>Desde</label>
        <input type="date" id="door-filter-from">
      </div>
      <div class="logs-filter-group">
        <label>Hasta</label>
        <input type="date" id="door-filter-to">
      </div>
      <div class="logs-filter-group">
        <label>Nombre / Código</label>
        <input type="text" id="door-filter-name" placeholder="Buscar…">
      </div>
      <div class="logs-filter-group">
        <label>&nbsp;</label>
        <button class="btn" id="btn-export-doors">↓ Exportar</button>
      </div>
    </div>`;
  panel.insertBefore(filters, tableEl);
  $('#door-filter-type').addEventListener('change', applyDoorFilters);
  $('#door-filter-from').addEventListener('change', applyDoorFilters);
  $('#door-filter-to').addEventListener('change', applyDoorFilters);
  $('#door-filter-name').addEventListener('input', applyDoorFilters);
  $('#btn-export-doors').addEventListener('click', exportDoors);

  try {
    const r = await api.logs.doors.list(did());
    state.doors = r.events || [];
    state.doorsPage = 1;
    applyDoorFilters();
    if (refreshBtn) toast(`${state.doors.length} eventos cargados`);
  } catch (e) {
    $('#doors-table').innerHTML = `<p class="muted">Error: ${escapeHtml(e.message)}</p>`;
    toast('Error recargando logs', 'error');
  } finally {
    if (refreshBtn) {
      refreshBtn.textContent = '↺ Recargar';
      refreshBtn.disabled = false;
    }
  }
}

function applyDoorFilters() {
  const typeFilter = $('#door-filter-type')?.value || '';
  const nameFilter = ($('#door-filter-name')?.value||'').toLowerCase().trim();
  const dateFrom   = $('#door-filter-from')?.value || '';
  const dateTo     = $('#door-filter-to')?.value   || '';
  state.doorsFiltered = state.doors.filter((e) => {
    if (typeFilter && String(e.Type) !== typeFilter) return false;
    if (nameFilter && !((e.Name||'').toLowerCase().includes(nameFilter) || (e.Code||'').toLowerCase().includes(nameFilter))) return false;
    if (dateFrom && (e.Date||'') < dateFrom) return false;
    if (dateTo   && (e.Date||'') > dateTo)   return false;
    return true;
  });
  state.doorsPage = 1;
  renderDoorsTable();
}

function setDoorsPage(p) { state.doorsPage = p; renderDoorsTable(); }

function exportDoors() {
  const blob = new Blob([JSON.stringify(state.doors, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `accesos_${currentDevice()?.name||'akuvox'}_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}

function renderDoorsTable() {
  const container = $('#doors-table');
  const typeMap   = {'Card':'Tarjeta','PIN':'PIN','Face':'Cara','Public':'Público','0':'Desconocido','1':'Tarjeta','2':'PIN','3':'Público','4':'Cara'};
  const { items, page, pages, total } = paginate(state.doorsFiltered, state.doorsPage);
  if (!items.length) { container.innerHTML = '<p class="muted" style="margin-top:.5rem">No hay eventos que coincidan.</p>'; return; }
  const rows = items.map((e) => `
    <tr>
      <td>${escapeHtml(e.Name||'—')}</td>
      <td><code>${escapeHtml(e.Code||'—')}</code></td>
      <td><span class="badge type">${typeMap[e.Type]||e.Type||'—'}</span></td>
      <td style="white-space:nowrap">${escapeHtml(e.Date||'')} ${escapeHtml(e.Time||'')}</td>
      <td>${String(e.Status)==='0'||String(e.Status).toLowerCase()==='success'
        ?'<span class="badge success">OK</span>'
        :'<span class="badge fail">FALLO</span>'}</td>
      <td><button class="btn small danger" onclick="deleteDoorEvent('${escapeHtml(e.ID)}')">×</button></td>
    </tr>`).join('');
  container.innerHTML = `
    <div class="table-wrap"><table>
      <thead><tr><th>Nombre</th><th>Código</th><th>Tipo</th><th>Fecha/Hora</th><th>Estado</th><th></th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <div class="pagination" id="doors-pagination"></div>`;
  renderPagination('doors-pagination', page, pages, total, 'setDoorsPage');
}

async function deleteDoorEvent(id) {
  const ok = await showConfirm('¿Borrar este evento de acceso?');
  if (!ok) return;
  try {
    const currentPage = state.doorsPage;
    await api.logs.doors.delete(did(), id);
    state.doors = state.doors.filter(e => e.ID !== id);
    applyDoorFilters();
    state.doorsPage = currentPage;
    renderDoorsTable();
  }
  catch (e) { toast('Error: ' + e.message, 'error'); }
}

$('#btn-refresh-doors').addEventListener('click', loadDoors);
$('#btn-clear-doors').addEventListener('click', async () => {
  if (!requireDevice()) return;
  const ok = await showConfirm('¿Borrar TODOS los eventos de puerta?', 'Borrar todo');
  if (!ok) return;
  try { await api.logs.doors.clear(did()); toast('Eventos borrados'); loadDoors(); }
  catch (e) { toast('Error: ' + e.message, 'error'); }
});

