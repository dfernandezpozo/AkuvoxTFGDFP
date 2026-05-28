// ============================================================
// DEVICES TABLE (admin only)
// ============================================================
function renderDevicesTable() {
  if (!isAdmin()) return;
  if (!state.devices.length) { $('#devices-table').innerHTML = '<p class="muted">No hay dispositivos.</p>'; return; }
  const rows = state.devices.map((d) => `
    <tr>
      <td>${d.id}</td>
      <td><strong>${escapeHtml(d.name)}</strong></td>
      <td><code>${escapeHtml(d.scheme)}://${escapeHtml(d.host)}${d.port!==80&&d.port!==443?':'+d.port:''}</code></td>
      <td>${escapeHtml(d.username)}</td>
      <td><span class="badge type">${escapeHtml(d.auth_mode)}</span></td>
      <td>
        <button class="btn small" onclick="useDevice(${d.id})">Usar</button>
        <button class="btn small" onclick="editDevice(${d.id})">Editar</button>
        <button class="btn small danger" onclick="deleteDevice(${d.id})">Borrar</button>
      </td>
    </tr>`).join('');
  $('#devices-table').innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>ID</th><th>Nombre</th><th>URL</th><th>Usuario</th><th>Auth</th><th></th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

function deviceFormHtml(d = {}) {
  return `<form id="device-form">
    <div class="form-group"><label>Nombre *</label><input type="text" name="name" value="${escapeHtml(d.name||'')}" placeholder="Ej. Puerta principal" required></div>
    <div class="form-row">
      <div class="form-group" style="flex:2"><label>Host / IP *</label><input type="text" name="host" value="${escapeHtml(d.host||'')}" placeholder="192.168.1.100" required></div>
      <div class="form-group" style="flex:1"><label>Puerto</label><input type="number" name="port" value="${d.port||80}"></div>
    </div>
    <div class="form-row">
      <div class="form-group" style="flex:1"><label>Esquema</label><select name="scheme"><option value="http" ${!d.scheme||d.scheme==='http'?'selected':''}>http</option><option value="https" ${d.scheme==='https'?'selected':''}>https</option></select></div>
      <div class="form-group" style="flex:1"><label>Auth</label><select name="auth_mode"><option value="basic" ${!d.auth_mode||d.auth_mode==='basic'?'selected':''}>Basic</option><option value="digest" ${d.auth_mode==='digest'?'selected':''}>Digest</option><option value="none" ${d.auth_mode==='none'?'selected':''}>None</option></select></div>
    </div>
    <div class="form-group"><label>Usuario *</label><input type="text" name="username" value="${escapeHtml(d.username||'admin')}" required></div>
    <div class="form-group"><label>Contraseña ${d.id?'(vacío = no cambiar)':'*'}</label><input type="password" name="password" ${d.id?'':'required'}></div>
    <div class="form-group"><label>Timeout (s)</label><input type="number" name="timeout" value="${d.timeout||10}"></div>
    <div class="modal-footer">
      <button type="button" class="btn" onclick="closeModal()">Cancelar</button>
      <button type="submit" class="btn primary">Guardar</button>
    </div>
  </form>`;
}

function wireDeviceForm(id) {
  $('#device-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData($('#device-form'));
    const payload = {
      name: fd.get('name'), host: fd.get('host'),
      port: parseInt(fd.get('port'),10)||80,
      scheme: fd.get('scheme'), username: fd.get('username'),
      password: fd.get('password')||'', auth_mode: fd.get('auth_mode'),
      timeout: parseInt(fd.get('timeout'),10)||10,
    };
    try {
      if (id) { await api.devices.update(id, payload); toast('Dispositivo actualizado'); closeModal(); loadDevices(); }
      else { const created = await api.devices.create(payload); toast('Dispositivo creado'); await loadDevices(); if (created?.id) setCurrentDevice(created.id); closeModal(); }
    } catch (err) { toast('Error: ' + (err.message || err.detail || JSON.stringify(err)), 'error'); }
  });
}

function newDevice()    { openModal('Nuevo dispositivo', deviceFormHtml()); wireDeviceForm(null); }
function editDevice(id) { const d=state.devices.find((x)=>x.id===id); if(!d)return; openModal('Editar dispositivo', deviceFormHtml(d)); wireDeviceForm(id); }
async function deleteDevice(id) {
  const d  = state.devices.find((x)=>x.id===id);
  const ok = await showConfirm(`¿Borrar el dispositivo "${d?.name||id}"?`);
  if (!ok) return;
  try {
    await api.devices.delete(id); toast('Dispositivo borrado');
    if (state.currentDeviceId===id) { state.currentDeviceId=null; localStorage.removeItem(STORAGE_KEY); }
    loadDevices();
  } catch (e) { toast('Error: '+e.message, 'error'); }
}
function useDevice(id) { setCurrentDevice(id); toast(`Usando ${currentDevice()?.name}`); }
$('#btn-new-device').addEventListener('click', newDevice);

