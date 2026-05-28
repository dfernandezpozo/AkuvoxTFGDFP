/**
 * @module main
 * @description Punto de arranque del panel. Se carga EL ÚLTIMO porque:
 *   - llama a init() cuando ya están definidas todas las funciones de features,
 *   - expone funciones a window.* para los onclick inline del HTML generado,
 *   - registra el toggle de tema (que recrea el gráfico del dashboard).
 * @requires todos los archivos de core/, features/ y components/ cargados antes.
 */
// ============================================================
// VIEW DISPATCHER
// ============================================================
function loadView(view) {
  if (view==='dashboard') loadDashboard();
  if (view==='users')     loadUsers();
  if (view==='logs')      loadDoors();
  if (view==='schedules') loadSchedules();
  if (view==='devices' && isAdmin()) renderDevicesTable();
}

init();

window.editUser=editUser; window.deleteUser=deleteUser; window.toggleRelay=toggleRelay;
window.deleteDoorEvent=deleteDoorEvent; window.editSchedule=editSchedule;
window.deleteSchedule=deleteSchedule; window.editDevice=editDevice;
window.deleteDevice=deleteDevice; window.useDevice=useDevice;
window.closeModal=closeModal; window.toggleScheduleMode=toggleScheduleMode;
window.goCreateSchedule=goCreateSchedule; window.setUsersPage=setUsersPage; window.setDoorsPage=setDoorsPage; window.setSchedulesPage=setSchedulesPage;

// ── THEME TOGGLE ─────────────────────────────────────────
(function() {
  const THEME_KEY = 'akuvox_theme';
  const root = document.documentElement;
  const btn  = document.getElementById('btn-theme');

  function applyTheme(theme) {
    const logoSrc = theme === 'light' ? '/icons/AkuvoxLogo.png' : '/icons/AkuvoxLogoClaro.png';
    const loginLogo  = document.getElementById('logo-login');
    const headerLogo = document.getElementById('logo-header');
    if (loginLogo)  loginLogo.src  = logoSrc;
    if (headerLogo) headerLogo.src = logoSrc;

    if (theme === 'light') {
      root.classList.add('light');
      btn.title = 'Cambiar a modo oscuro';
      btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    } else {
      root.classList.remove('light');
      btn.title = 'Cambiar a modo claro';
      btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
    }
    localStorage.setItem(THEME_KEY, theme);
  }

  applyTheme(localStorage.getItem(THEME_KEY) || 'dark');

  btn.addEventListener('click', () => {
    applyTheme(root.classList.contains('light') ? 'dark' : 'light');
    // Recrear el gráfico con los colores del nuevo tema
    if (typeof accessChartInstance !== 'undefined' && accessChartInstance) {
      accessChartInstance.destroy();
      accessChartInstance = null;
    }
    if (typeof loadDashboard === 'function' && document.querySelector('.tab.active')?.dataset?.view === 'dashboard') {
      loadDashboard();
    }
  });
})();

