// ============================================================
// HELPER: garantiza que un horario existe en el dispositivo destino.
// Busca por nombre; si no existe lo crea con los mismos parámetros.
// Devuelve el DisplayID del horario en el dispositivo destino,
// o null si no hay horario que copiar.
// ============================================================
/**
 * @function ensureScheduleInDevice
 * @description Garantiza que un horario existe en el dispositivo destino antes de
 *              asignarlo a un usuario. Si el horario no existe en destino, lo crea
 *              copiando los parámetros del dispositivo origen.
 *              Retorna null si el horario es de sistema (1001=Always, 1002=Never).
 *
 * @param {string} scheduleDisplayID  DisplayID del horario a verificar/crear
 * @param {number} sourceDevId        ID del dispositivo origen (donde está el horario)
 * @param {number} destDevId          ID del dispositivo destino (donde debe existir)
 *
 * @returns {Promise<string|null>} DisplayID del horario en el dispositivo destino, o null
 */
async function ensureScheduleInDevice(scheduleDisplayID, sourceDevId, destDevId) {
  if (!scheduleDisplayID || scheduleDisplayID === '1001' || scheduleDisplayID === '1002') {
    // 1001=Always, 1002=Never — son de sistema, no hace falta crearlos
    return scheduleDisplayID || null;
  }
  if (sourceDevId === destDevId) return scheduleDisplayID;

  try {
    // Encontrar el horario origen por DisplayID
    const sourceSched = state.schedules.find(s => String(s.DisplayID) === String(scheduleDisplayID));
    if (!sourceSched) return null;

    // Buscar en el dispositivo destino si ya existe un horario con el mismo nombre
    const destR = await api.schedules.list(destDevId);
    const destScheds = destR.schedules || [];
    const existing = destScheds.find(s => s.Name === sourceSched.Name);

    // IMPORTANTE: Type='0' es falsy en JS, así que NO usar || '2' para el tipo.
    const srcType = sourceSched.Type !== undefined ? String(sourceSched.Type) : '2';
    // El firmware devuelve DateStart como YYYYMMDD; el backend espera YYYY-MM-DD.
    function firmwareToInputDate(d) {
      if (!d || d.length !== 8) return '';
      return d.slice(0,4) + '-' + d.slice(4,6) + '-' + d.slice(6,8);
    }
    const payload = {
      name:       sourceSched.Name,
      type:       srcType,
      days:       ['Mon','Tue','Wed','Thur','Fri','Sat','Sun']
                    .filter(k => sourceSched[k] === '1')
                    .map(k => ({Mon:'mon',Tue:'tue',Wed:'wed',Thur:'thu',Fri:'fri',Sat:'sat',Sun:'sun'})[k]),
      date_start: firmwareToInputDate(sourceSched.DateStart),
      date_end:   firmwareToInputDate(sourceSched.DateEnd),
      time_start: sourceSched.TimeStart || '00:00',
      time_end:   sourceSched.TimeEnd   || '23:59',
    };

    if (existing) {
      // Ya existe — actualizarlo por si tenía datos incorrectos de una sync anterior
      const destType = existing.Type !== undefined ? String(existing.Type) : '2';
      const needsUpdate = destType !== srcType ||
                          existing.DateStart !== (sourceSched.DateStart || '') ||
                          existing.DateEnd   !== (sourceSched.DateEnd   || '');
      if (needsUpdate) {
        await api.schedules.update(destDevId, existing.ID, payload);
      }
      return String(existing.DisplayID);
    }

    // No existe → crearlo
    await api.schedules.create(destDevId, payload);

    // Obtener el DisplayID recién creado
    const newR = await api.schedules.list(destDevId);
    const created = (newR.schedules || []).find(s => s.Name === sourceSched.Name);
    return created ? String(created.DisplayID) : null;
  } catch (err) {
    console.error('Error sincronizando horario:', err);
    return null;
  }
}

