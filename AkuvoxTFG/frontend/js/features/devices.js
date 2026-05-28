// ============================================================
// DEVICES
// ============================================================
async function loadDevices() {
  try {
    const r = await api.devices.list();
    state.devices = r.devices || [];
    renderDeviceSelector();
    if (isAdmin()) renderDevicesTable();
    const saved = parseInt(localStorage.getItem(STORAGE_KEY), 10);
    if (saved && state.devices.find((d) => d.id === saved)) setCurrentDevice(saved);
    else if (state.devices.length > 0) setCurrentDevice(state.devices[0].id);
    else setCurrentDevice(null);
  } catch (e) { toast('Error cargando dispositivos: ' + e.message, 'error'); }
}

function renderDeviceSelector() {
  const sel = $('#device-select');
  if (!state.devices.length) { sel.innerHTML = '<option value="">— Sin dispositivos —</option>'; return; }
  sel.innerHTML = state.devices.map((d) =>
    `<option value="${d.id}">${escapeHtml(d.name)} (${escapeHtml(d.host)})</option>`
  ).join('');
  if (state.currentDeviceId) sel.value = state.currentDeviceId;
}

function setCurrentDevice(id) {
  state.currentDeviceId = id;
  $('#doors-toolbar')?.remove();
  $('#users-toolbar')?.remove();
  if (id) { localStorage.setItem(STORAGE_KEY, String(id)); $('#device-select').value = id; }
  else localStorage.removeItem(STORAGE_KEY);
  checkDeviceStatus();
  const activeTab = document.querySelector('.tab.active');
  if (activeTab) loadView(activeTab.dataset.view);
}

$('#device-select').addEventListener('change', (e) => {
  const id = parseInt(e.target.value, 10);
  if (id) setCurrentDevice(id);
});

async function checkDeviceStatus() {
  const el = $('#device-status');
  if (!did()) { el.textContent = 'Selecciona un dispositivo'; el.className = 'status'; return; }
  el.textContent = 'Comprobando…'; el.className = 'status';
  try {
    const r = await api.devices.ping(did());
    if (r.connected) { el.textContent = `${currentDevice()?.name || 'Dispositivo'} · conectado`; el.className = 'status online'; }
    else { el.textContent = `Sin conexión: ${r.error}`; el.className = 'status offline'; }
  } catch (e) { el.textContent = 'Error: ' + e.message; el.className = 'status offline'; }
}

// ============================================================
// TABS
// ============================================================
$$('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    if (tab.dataset.view === 'devices' && !isAdmin()) return;
    $$('.tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    $$('.view').forEach((v) => v.classList.remove('active'));
    $(`#view-${tab.dataset.view}`).classList.add('active');
    loadView(tab.dataset.view);
  });
});

