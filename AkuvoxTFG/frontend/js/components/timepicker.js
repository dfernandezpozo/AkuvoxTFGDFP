// ============================================================
(function() {
  function pad(n) { return String(n).padStart(2,'0'); }

  function createTimepicker(inputEl) {
    const wrapper = document.createElement('div');
    wrapper.className = 'tp-wrapper';
    inputEl.parentNode.insertBefore(wrapper, inputEl);
    wrapper.appendChild(inputEl);
    inputEl.style.display = 'none';
    const hiddenVal = inputEl.value || '08:00';
    inputEl.setAttribute('type', 'text');
    inputEl.value = hiddenVal;
    let [hh, mm] = hiddenVal.split(':').map(Number);

    const btn = document.createElement('div');
    btn.className = 'tp-input';
    btn.innerHTML = `<span class="tp-display">${pad(hh)}:${pad(mm)}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
    wrapper.appendChild(btn);

    const popup = document.createElement('div');
    popup.className = 'tp-popup';
    document.body.appendChild(popup);

    function render() {
      popup.innerHTML = `
        <div class="tp-title">Selecciona hora</div>
        <div class="tp-cols">
          <div class="tp-col">
            <div class="tp-col-label">Hora</div>
            <button class="tp-btn" id="tp-h-up">▲</button>
            <div class="tp-val" id="tp-h">${pad(hh)}</div>
            <button class="tp-btn" id="tp-h-dn">▼</button>
          </div>
          <div class="tp-sep">:</div>
          <div class="tp-col">
            <div class="tp-col-label">Min</div>
            <button class="tp-btn" id="tp-m-up">▲</button>
            <div class="tp-val" id="tp-m">${pad(mm)}</div>
            <button class="tp-btn" id="tp-m-dn">▼</button>
          </div>
        </div>
        <div class="tp-footer"><button class="tp-ok">OK</button></div>`;

      const update = () => {
        popup.querySelector('#tp-h').textContent = pad(hh);
        popup.querySelector('#tp-m').textContent = pad(mm);
      };

      popup.querySelector('#tp-h-up').addEventListener('click', (e) => { e.stopPropagation(); hh = (hh + 1) % 24; update(); });
      popup.querySelector('#tp-h-dn').addEventListener('click', (e) => { e.stopPropagation(); hh = (hh + 23) % 24; update(); });
      popup.querySelector('#tp-m-up').addEventListener('click', (e) => { e.stopPropagation(); mm = (mm + 5) % 60; update(); });
      popup.querySelector('#tp-m-dn').addEventListener('click', (e) => { e.stopPropagation(); mm = (mm + 55) % 60; update(); });
      popup.querySelector('.tp-ok').addEventListener('click', (e) => { e.stopPropagation(); setVal(); close(); });
    }

    function setVal() {
      const val = `${pad(hh)}:${pad(mm)}`;
      inputEl.value = val;
      btn.querySelector('.tp-display').textContent = val;
      inputEl.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function open() {
      document.querySelectorAll('.dp-popup.open, .tp-popup.open').forEach(p => { p.classList.remove('open'); });
      document.querySelectorAll('.dp-input.active, .tp-input.active').forEach(b => { b.classList.remove('active'); });
      render();
      popup.classList.add('open');
      btn.classList.add('active');
      const r = btn.getBoundingClientRect();
      const popH = popup.offsetHeight;
      let left = r.left;
      if (left + 180 > window.innerWidth - 8) left = window.innerWidth - 180 - 8;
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
  }

  function initTimepickers(root = document) {
    root.querySelectorAll('input[type="time"]:not(.tp-initialized)').forEach(el => {
      el.classList.add('tp-initialized');
      createTimepicker(el);
    });
  }

  const obs = new MutationObserver(() => initTimepickers());
  obs.observe(document.body, { childList: true, subtree: true });

  window.initTimepickers = initTimepickers;
})();
