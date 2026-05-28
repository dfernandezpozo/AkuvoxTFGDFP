/**
 * @module api
 * @description Cliente HTTP del frontend para comunicarse con el backend FastAPI.
 *              Todas las peticiones incluyen automáticamente el JWT almacenado en
 *              localStorage y el header Content-Type: application/json.
 *              Si el servidor responde 401, limpia el token y recarga la página.
 *
 * @example
 *   // Login
 *   const { access_token } = await api.auth.login("admin", "password");
 *
 *   // Listar usuarios del dispositivo 1
 *   const { users } = await api.devices.list();
 */

// Cliente HTTP -> backend FastAPI (multi-dispositivo + JWT)

/**
 * @function getToken
 * @description Obtiene el JWT almacenado en localStorage.
 *
 * @returns {string|null} Token JWT o null si no hay sesión activa
 */
function getToken() {
  return localStorage.getItem('akuvox_token');
}

/**
 * @function request
 * @description Función base para todas las peticiones HTTP al backend.
 *              Inyecta automáticamente el JWT, maneja errores 401 (sesión expirada)
 *              y lanza un Error con el mensaje del servidor en caso de fallo.
 *
 * @param {string} path     Ruta relativa del endpoint (ej: "/api/devices")
 * @param {Object} options  Opciones fetch: method, body, headers...
 *
 * @returns {Promise<Object>} Respuesta JSON parseada
 *
 * @throws {Error} Si la respuesta HTTP no es OK, con el mensaje de error del servidor
 */
async function request(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(path, { ...options, headers, cache: 'no-store' });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};

  if (res.status === 401) {
    localStorage.removeItem('akuvox_token');
    window.location.reload();
    throw new Error('Sesión expirada');
  }

  if (!res.ok) {
    throw new Error(data.detail || data.error || `HTTP ${res.status}`);
  }
  return data;
}

/**
 * @constant api
 * @description Objeto que agrupa todos los endpoints de la API organizados por recurso.
 *              Cada método devuelve una Promise con la respuesta JSON del servidor.
 *
 * @property {Object} auth      - Autenticación: login, me
 * @property {Object} devices   - CRUD de dispositivos + ping
 * @property {Object} users     - CRUD de usuarios + scan RFID
 * @property {Object} logs      - Logs de puertas, llamadas y nivel de sistema
 * @property {Object} schedules - CRUD de horarios
 */
const api = {
  auth: {
    login: (username, password) => request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
    me: () => request('/api/auth/me'),
  },

  devices: {
    list:   ()       => request('/api/devices'),
    get:    (id)     => request(`/api/devices/${id}`),
    create: (d)      => request('/api/devices', { method: 'POST', body: JSON.stringify(d) }),
    update: (id, d)  => request(`/api/devices/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (id)     => request(`/api/devices/${id}`, { method: 'DELETE' }),
    ping:   (id)     => request(`/api/devices/${id}/ping`),
  },

  users: {
    list:   (did)        => request(`/api/devices/${did}/users`),
    add:    (did, u)     => request(`/api/devices/${did}/users`, { method: 'POST', body: JSON.stringify(u) }),
    update: (did, id, u) => request(`/api/devices/${did}/users/${id}`, { method: 'PUT', body: JSON.stringify(u) }),
    delete: (did, ids)   => request(`/api/devices/${did}/users`, { method: 'DELETE', body: JSON.stringify({ ids }) }),
    scan:   (did)        => request(`/api/devices/${did}/users/scan`, { method: 'POST' }),
  },

  logs: {
    doors: {
      list:   (did)     => request(`/api/devices/${did}/logs/doors`),
      delete: (did, id) => request(`/api/devices/${did}/logs/doors/${id}`, { method: 'DELETE' }),
      clear:  (did)     => request(`/api/devices/${did}/logs/doors`, { method: 'DELETE' }),
    },
    calls: {
      list:   (did, type) => request(`/api/devices/${did}/logs/calls` + (type ? `?type=${type}` : '')),
      delete: (did, id)   => request(`/api/devices/${did}/logs/calls/${id}`, { method: 'DELETE' }),
      clear:  (did, type = 'All') => request(`/api/devices/${did}/logs/calls?type=${type}`, { method: 'DELETE' }),
    },
    system: {
      getLevel: (did)        => request(`/api/devices/${did}/logs/system/level`),
      setLevel: (did, level) => request(`/api/devices/${did}/logs/system/level`, {
        method: 'PUT', body: JSON.stringify({ level }),
      }),
    },
  },

  schedules: {
    list:   (did)         => request(`/api/devices/${did}/schedules`),
    create: (did, s)      => request(`/api/devices/${did}/schedules`, { method: 'POST', body: JSON.stringify(s) }),
    update: (did, id, s)  => request(`/api/devices/${did}/schedules/${id}`, { method: 'PUT', body: JSON.stringify(s) }),
    delete: (did, id)     => request(`/api/devices/${did}/schedules/${id}`, { method: 'DELETE' }),
    clear:  (did)         => request(`/api/devices/${did}/schedules`, { method: 'DELETE' }),
  },
};