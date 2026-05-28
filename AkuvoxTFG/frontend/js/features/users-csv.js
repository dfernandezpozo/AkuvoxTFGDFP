// ============================================================
// HELPER: calcula el siguiente UserID libre para un dispositivo
// ============================================================
async function getNextUserIdForDevice(devId) {
  try {
    const r = await api.users.list(devId);
    const users = r.users || [];
    if (!users.length) return '1';
    // Filtrar solo IDs numéricos válidos (ignorar IDs corruptos como 'damievictor')
    const numericIds = users
      .map((u) => parseInt(u.UserID || u.ID))
      .filter((n) => !isNaN(n) && n > 0);
    if (!numericIds.length) return '1';
    return String(Math.max(...numericIds) + 1);
  } catch {
    return '1';
  }
}

async function importUsersCSV(file) {
  if (!file || !requireDevice()) return;
  try {
    const text = await file.text();
    const lines = text.trim().split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error('El CSV no tiene datos');

    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));

    const colMap = {
      UserID:       ['userid','id','user_id','user id'],
      Name:         ['name','nombre'],
      CardCode:     ['cardcode','tarjeta','card','rfcard','rf card','card code'],
      PrivatePIN:   ['privatepin','pin','private_pin','pin privado'],
      LiftFloorNum: ['liftfloornum','pisos','floor','floor no','floornum'],
    };

    function findCol(headers, aliases) {
      const h = headers.map(x => x.toLowerCase());
      for (const a of aliases) {
        const idx = h.indexOf(a);
        if (idx !== -1) return idx;
      }
      return -1;
    }

    const idxMap = {};
    for (const [field, aliases] of Object.entries(colMap)) {
      idxMap[field] = findCol(headers, aliases);
    }

    if (idxMap.Name === -1) throw new Error('El CSV debe tener una columna "Name" o "Nombre"');

    const users = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''));
      const user = {
        UserID:    idxMap.UserID !== -1 ? cols[idxMap.UserID] : String(getNextUserId() + i - 1),
        Name:      cols[idxMap.Name] || '',
        CardCode:  idxMap.CardCode !== -1 ? cols[idxMap.CardCode] : '',
        PrivatePIN: idxMap.PrivatePIN !== -1 ? cols[idxMap.PrivatePIN] : generatePin(),
        LiftFloorNum: idxMap.LiftFloorNum !== -1 ? cols[idxMap.LiftFloorNum] : '1',
        Type: '0', WebRelay: '1',
        ScheduleRelay: '1001-1', ScheduleSRelay: '',
        RelayScheduleActivationPermission: '1', LockDownByPass: '-1',
      };
      if (!user.Name) continue;
      users.push(user);
    }

    if (!users.length) throw new Error('No se encontraron usuarios válidos en el CSV');

    const ok = await showConfirm(`¿Importar ${users.length} usuario(s) desde CSV?`, 'Importar');
    if (!ok) return;

    let success = 0, fail = 0;
    for (const u of users) {
      try { await api.users.add(did(), u); success++; }
      catch { fail++; }
    }
    toast(`Importados: ${success} ok${fail > 0 ? ', ' + fail + ' errores' : ''}`);
    loadUsers();
  } catch (e) { toast('Error importando CSV: ' + e.message, 'error'); }
}

function exportUsers() {
  const blob = new Blob([JSON.stringify(state.users, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `usuarios_${currentDevice()?.name||'akuvox'}_${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}

function exportUsersCSV() {
  const headers = ['UserID','Name','CardCode','PrivatePIN','LiftFloorNum','WebRelay','ScheduleRelay'];
  const rows = state.users.map(u =>
    headers.map(h => `"${String(u[h]||'').replace(/"/g,'""')}"`).join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `usuarios_${currentDevice()?.name||'akuvox'}_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
}

async function importUsers(file) {
  if (!file || !requireDevice()) return;
  try {
    const users = JSON.parse(await file.text());
    if (!Array.isArray(users)) throw new Error('El fichero debe ser un array de usuarios');
    let ok = 0, fail = 0;
    for (const u of users) { try { await api.users.add(did(), u); ok++; } catch { fail++; } }
    toast(`Importados: ${ok} ok, ${fail} errores`);
    loadUsers();
  } catch (e) { toast('Error importando: ' + e.message, 'error'); }
}

