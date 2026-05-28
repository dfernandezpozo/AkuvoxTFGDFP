// ============================================================
// DASHBOARD
// ============================================================
async function loadDashboard() {
  if (!did()) {
    $('#no-device-banner').classList.remove('hidden');
    $('#dashboard-content').classList.add('hidden');
    return;
  }
  $('#no-device-banner').classList.add('hidden');
  $('#dashboard-content').classList.remove('hidden');

  const [u, d, s] = await Promise.allSettled([
    api.users.list(did()),
    api.logs.doors.list(did()),
    api.schedules.list(did()),
  ]);

  $('#stat-users').textContent     = u.status === 'fulfilled' ? u.value.count : '—';
  $('#stat-doors').textContent     = d.status === 'fulfilled' ? d.value.count : '—';
  $('#stat-schedules').textContent = s.status === 'fulfilled' ? s.value.count : '—';

  if (d.status === 'fulfilled') {
    const events = d.value.events || [];
    renderSimpleDoorsTable($('#recent-doors'), events.slice(0, 5));
    renderAccessChart(events);
  } else {
    $('#recent-doors').innerHTML = '<p class="muted">No se pudieron cargar los eventos</p>';
  }
}

let accessChartInstance = null;

function renderAccessChart(events) {
  const canvas = document.getElementById('access-chart');
  if (!canvas) return;

  const days = [];
  const labels = [];
  const okCounts   = [];
  const failCounts = [];
  const dayNames   = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    days.push(iso);
    labels.push(i === 0 ? 'Hoy' : dayNames[d.getDay()]);
  }

  days.forEach((day, idx) => {
    const dayEvents = events.filter((e) => (e.Date || '').startsWith(day));
    okCounts.push(dayEvents.filter((e) => String(e.Status) === '0' || String(e.Status).toLowerCase() === 'success').length);
    failCounts.push(dayEvents.filter((e) => String(e.Status) !== '0' && String(e.Status).toLowerCase() !== 'success').length);
  });

  const isLight = document.documentElement.classList.contains('light');
  const gridColor  = isLight ? 'rgba(0,0,0,0.12)'  : 'rgba(255,255,255,0.08)';
  const textColor  = isLight ? '#2d6e4a'            : '#8a9e92';
  const primary    = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();

  if (accessChartInstance) accessChartInstance.destroy();

  accessChartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'OK', data: okCounts, backgroundColor: primary, borderRadius: 4, borderSkipped: false },
        { label: 'Fallo', data: failCounts, backgroundColor: 'rgba(248,113,113,0.7)', borderRadius: 4, borderSkipped: false },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: textColor, font: { size: 11 }, boxWidth: 12, padding: 16 } },
        tooltip: {
          backgroundColor: isLight ? '#fff' : '#1c2620',
          borderColor: isLight ? '#b8ddc8' : '#304038',
          borderWidth: 1,
          titleColor: isLight ? '#0f2d1e' : '#e2e8e4',
          bodyColor: textColor,
        },
      },
      scales: {
        x: { stacked: false, grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 } } },
        y: { stacked: false, beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor, font: { size: 11 }, stepSize: 1 } },
      },
    },
  });
}

function renderSimpleDoorsTable(container, events) {
  const typeMap = {'Card':'Tarjeta','PIN':'PIN','Face':'Cara','Public':'Público','0':'Desconocido','1':'Tarjeta','2':'PIN','3':'Público','4':'Cara'};
  if (!events.length) { container.innerHTML = '<p class="muted">No hay eventos recientes.</p>'; return; }
  const rows = events.map((e) => `
    <tr>
      <td>${escapeHtml(e.Name || '—')}</td>
      <td><span class="badge type">${typeMap[e.Type] || e.Type || '—'}</span></td>
      <td><code>${escapeHtml(e.Code || '—')}</code></td>
      <td style="white-space:nowrap">${escapeHtml(e.Date || '')} ${escapeHtml(e.Time || '')}</td>
      <td>${String(e.Status)==='0'||String(e.Status).toLowerCase()==='success'
        ? '<span class="badge success">OK</span>'
        : '<span class="badge fail">FALLO</span>'}</td>
    </tr>`).join('');
  container.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>Nombre</th><th>Tipo</th><th>Código</th><th>Fecha/Hora</th><th>Estado</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

