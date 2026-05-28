// ============================================================
// AUTH
// ============================================================
function isLoggedIn() { return !!localStorage.getItem(TOKEN_KEY); }
function showLogin()  { $('#login-screen').classList.remove('hidden'); $('#main-panel').classList.add('hidden'); }
function showPanel()  { $('#login-screen').classList.add('hidden'); $('#main-panel').classList.remove('hidden'); }
function isAdmin()    { return state.currentUser === 'admin'; }

function applyAdminUI() {
  $$('.admin-only').forEach(el => {
    el.style.display = isAdmin() ? '' : 'none';
  });
}

async function init() {
  if (!isLoggedIn()) { showLogin(); return; }
  try {
    const me = await api.auth.me();
    state.currentUser = me.username;
    showPanel();
    applyAdminUI();
    loadDevices();
    setInterval(checkDeviceStatus, 30000);
  } catch {
    localStorage.removeItem(TOKEN_KEY);
    showLogin();
  }
}

$('#btn-login').addEventListener('click', async () => {
  const username = $('#login-user').value.trim();
  const password = $('#login-pass').value;
  const errEl    = $('#login-error');
  errEl.classList.add('hidden');
  if (!username || !password) { errEl.textContent = 'Introduce usuario y contraseña'; errEl.classList.remove('hidden'); return; }
  $('#btn-login').textContent = 'Entrando…';
  $('#btn-login').disabled = true;
  try {
    const r = await api.auth.login(username, password);
    localStorage.setItem(TOKEN_KEY, r.access_token);
    state.currentUser = username;
    showPanel();
    applyAdminUI();
    loadDevices();
    setInterval(checkDeviceStatus, 30000);
  } catch {
    errEl.textContent = 'Usuario o contraseña incorrectos';
    errEl.classList.remove('hidden');
  } finally {
    $('#btn-login').textContent = 'Iniciar sesión';
    $('#btn-login').disabled = false;
  }
});

$('#login-pass').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-login').click(); });
$('#login-user').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#login-pass').focus(); });

$('#btn-logout').addEventListener('click', () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(STORAGE_KEY);
  state.currentUser = null;
  showLogin();
  $('#login-user').value = '';
  $('#login-pass').value = '';
});

