// ============================================================
// CUSTOM DATEPICKER
// ============================================================
(function() {
  const DAYS = ['L','M','X','J','V','S','D'];
  const MONTHS = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];

  function pad(n) { return String(n).padStart(2,'0'); }
  function toISO(d) { return d ? `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}` : ''; }
  function fromISO(s) { if (!s) return null; const [y,m,d] = s.split('-').map(Number); return new Date(y,m-1,d); }
  function fmt(d) { return d ? `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()}` : ''; }

  function createDatepicker(inputEl) {
    const wrapper = document.createElement('div');
    wrapper.className = 'dp-wrapper';
    inputEl.parentNode.insertBefore(wrapper, inputEl);
    wrapper.appendChild(inputEl);
    // Leer el valor ANTES de tocar nada: getAttribute devuelve el atributo HTML
    // original del template; .value puede estar vacío si el browser aún no
    // ha sincronizado el DOM tras el appendChild.
    const hiddenDateVal = inputEl.getAttribute('value') || inputEl.value || '';
    inputEl.style.display = 'none';
    inputEl.setAttribute('type', 'text');
    // Restaurar el valor: cambiar el tipo lo resetea en algunos browsers
    inputEl.value = hiddenDateVal;

    const btn = document.createElement('div');
    btn.className = 'dp-input';
    btn.innerHTML = `<span class="dp-display">dd/mm/aaaa</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
    wrapper.appendChild(btn);

    const popup = document.createElement('div');
    popup.className = 'dp-popup';
    document.body.appendChild(popup);

    let current = new Date();
    let selected = null;

    function render() {
      const y = current.getFullYear();
      const m = current.getMonth();
      const today = new Date();
      const firstDay = new Date(y, m, 1);
      const lastDay  = new Date(y, m+1, 0);
      let startDow = firstDay.getDay();
      startDow = startDow === 0 ? 6 : startDow - 1;

      let days = '';
      DAYS.forEach(d => { days += `<div class="dp-dow">${d}</div>`; });

      for (let i = startDow - 1; i >= 0; i--) {
        const d = new Date(y, m, -i);
        days += `<div class="dp-day other-month">${d.getDate()}</div>`;
      }
      for (let d = 1; d <= lastDay.getDate(); d++) {
        const date = new Date(y, m, d);
        const isToday = toISO(date) === toISO(today);
        const isSel   = selected && toISO(date) === toISO(selected);
        const cls = ['dp-day', isToday?'today':'', isSel?'selected':''].join(' ');
        days += `<div class="${cls}" data-date="${toISO(date)}">${d}</div>`;
      }
      const remaining = 42 - startDow - lastDay.getDate();
      for (let d = 1; d <= remaining; d++) {
        days += `<div class="dp-day other-month">${d}</div>`;
      }

      popup.innerHTML = `
        <div class="dp-header">
          <button class="dp-nav" id="dp-prev">‹</button>
          <span class="dp-month-label">${MONTHS[m]} ${y}</span>
          <button class="dp-nav" id="dp-next">›</button>
        </div>
        <div class="dp-grid">${days}</div>
        <div class="dp-footer">
          <button class="dp-clear">Borrar</button>
          <button class="dp-today-btn">Hoy</button>
        </div>`;

      popup.querySelector('#dp-prev').addEventListener('click', (e) => { e.stopPropagation(); current = new Date(y, m-1, 1); render(); });
      popup.querySelector('#dp-next').addEventListener('click', (e) => { e.stopPropagation(); current = new Date(y, m+1, 1); render(); });
      popup.querySelector('.dp-clear').addEventListener('click', (e) => { e.stopPropagation(); setVal(null); close(); });
      popup.querySelector('.dp-today-btn').addEventListener('click', (e) => { e.stopPropagation(); setVal(new Date()); close(); });

      popup.querySelectorAll('.dp-day[data-date]').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          setVal(fromISO(el.dataset.date));
          close();
        });
      });
    }

    function setVal(date) {
      selected = date;
      inputEl.value = toISO(date);
      btn.querySelector('.dp-display').textContent = fmt(date) || 'dd/mm/aaaa';
      inputEl.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function open() {
      document.querySelectorAll('.dp-popup.open, .tp-popup.open').forEach(p => { p.classList.remove('open'); });
      document.querySelectorAll('.dp-input.active, .tp-input.active').forEach(b => { b.classList.remove('active'); });
      if (selected) current = new Date(selected.getFullYear(), selected.getMonth(), 1);
      render();
      popup.classList.add('open');
      btn.classList.add('active');
      const r = btn.getBoundingClientRect();
      const popH = popup.offsetHeight;
      const popW = Math.min(240, window.innerWidth - 16);
      popup.style.width = popW + 'px';
      let left = r.left;
      if (left + popW > window.innerWidth - 8) left = window.innerWidth - popW - 8;
      if (left < 8) left = 8;
      popup.style.left = left + 'px';
      if (window.innerHeight - r.bottom > popH + 8) {
        popup.style.top = (r.bottom + 4) + 'px';
      } else {
        popup.style.top = (r.top - popH - 4) + 'px';
      }
    }
    function close() { popup.classList.remove('open'); btn.classList.remove('active'); }

    btn.addEventListener('click', (e) => { e.stopPropagation(); popup.classList.contains('open') ? close() : open(); });
    document.addEventListener('click', (e) => { if (!wrapper.contains(e.target)) close(); });

    if (inputEl.value) setVal(fromISO(inputEl.value));
  }

  function initDatepickers(root = document) {
    root.querySelectorAll('input[type="date"]:not(.dp-initialized)').forEach(el => {
      el.classList.add('dp-initialized');
      createDatepicker(el);
    });
  }

  const obs = new MutationObserver(() => initDatepickers());
  obs.observe(document.body, { childList: true, subtree: true });

  window.initDatepickers = initDatepickers;
})();

// ============================================================
// CUSTOM TIMEPICKER
