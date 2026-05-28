// ============================================================
// UTILS
// ============================================================
function toast(msg, type = 'success') {
  const el = $('#toast');
  el.textContent = msg;
  el.className = `toast ${type}`;
  setTimeout(() => el.classList.add('hidden'), 3500);
}

function escapeHtml(s) {
  if (s == null) return '';
  return String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}

function openModal(title, html) {
  $('#modal-title').textContent = title;
  $('#modal-body').innerHTML = html;
  $('#modal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  $('#modal').classList.add('hidden');
  document.body.style.overflow = '';
}
$('#modal-close').addEventListener('click', closeModal);
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

function showConfirm(message, okLabel = 'Eliminar') {
  return new Promise((resolve) => {
    $('#confirm-message').textContent = message;
    $('#confirm-ok').textContent = okLabel;
    $('#confirm-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    function cleanup() {
      $('#confirm-modal').classList.add('hidden');
      document.body.style.overflow = '';
      ['confirm-ok','confirm-cancel','confirm-close'].forEach(id => {
        const el = document.getElementById(id);
        el.replaceWith(el.cloneNode(true));
      });
    }
    document.getElementById('confirm-ok').addEventListener('click',    () => { cleanup(); resolve(true);  });
    document.getElementById('confirm-cancel').addEventListener('click', () => { cleanup(); resolve(false); });
    document.getElementById('confirm-close').addEventListener('click',  () => { cleanup(); resolve(false); });
    $('#confirm-modal').addEventListener('click', (e) => {
      if (e.target.id === 'confirm-modal') { cleanup(); resolve(false); }
    }, { once: true });
  });
}

function currentDevice() { return state.devices.find((d) => d.id === state.currentDeviceId); }
function did() { return state.currentDeviceId; }
function requireDevice() {
  if (!did()) { toast('Selecciona un dispositivo primero', 'error'); return false; }
  return true;
}

