// ============================================================
// PAGINATION
// ============================================================
function paginate(items, page) {
  const total = items.length;
  const pages = Math.ceil(total / PAGE_SIZE) || 1;
  const p     = Math.min(Math.max(page, 1), pages);
  return { items: items.slice((p-1)*PAGE_SIZE, p*PAGE_SIZE), page: p, pages, total };
}

function renderPagination(containerId, page, pages, total, onPage) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (pages <= 1) { container.innerHTML = `<span>${total} registros</span>`; return; }
  let btns = '';
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1)
      btns += `<button class="page-btn ${i===page?'active':''}" onclick="${onPage}(${i})">${i}</button>`;
    else if (Math.abs(i - page) === 2)
      btns += `<span class="page-ellipsis">…</span>`;
  }
  container.innerHTML = `
    <span class="page-info">${total} registros · Pág ${page}/${pages}</span>
    <div class="pagination-controls">
      <button class="page-btn" onclick="${onPage}(${page-1})" ${page<=1?'disabled':''}>‹</button>
      ${btns}
      <button class="page-btn" onclick="${onPage}(${page+1})" ${page>=pages?'disabled':''}>›</button>
    </div>
  `;
}

