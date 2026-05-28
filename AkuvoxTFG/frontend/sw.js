/**
 * @module sw
 * @description Service Worker de la PWA Akubox.
 *              Estrategia híbrida de caché:
 *              - Assets estáticos (HTML, CSS, JS, iconos): Cache-First con fallback a red.
 *              - Llamadas a la API (/api/*): sin interceptar — las gestiona el navegador
 *                directamente para evitar ERR_FAILED al re-fetch desde el SW.
 *
 * @note Al actualizar el SW, incrementar CACHE_NAME para invalidar la caché anterior.
 */

/** @constant {string} CACHE_NAME - Incrementar al desplegar cambios. */
const CACHE_NAME = 'akuvox-v3';

/** @constant {string[]} STATIC_ASSETS - Precacheados en install para uso offline. */
const STATIC_ASSETS = [
  '/',
  '/static/index.html',
  '/static/css/styles.css',
  // Núcleo
  '/static/js/core/config.js',
  '/static/js/core/api.js',
  '/static/js/core/utils.js',
  '/static/js/core/pagination.js',
  // Funcionalidades
  '/static/js/features/auth.js',
  '/static/js/features/devices.js',
  '/static/js/features/dashboard.js',
  '/static/js/features/users.js',
  '/static/js/features/schedule-copy.js',
  '/static/js/features/users-csv.js',
  '/static/js/features/user-form.js',
  '/static/js/features/doors.js',
  '/static/js/features/schedules.js',
  '/static/js/features/devices-admin.js',
  // Componentes
  '/static/js/components/datepicker.js',
  '/static/js/components/timepicker.js',
  // Arranque
  '/static/js/main.js',
  // Iconos
  '/icons/AkuvoxLogo.png',
  '/icons/AkuvoxLogoClaro.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);

  // API calls → dejar pasar sin interceptar (evita ERR_FAILED en el SW)
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // Estáticos → cache first, red como fallback
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
        }
        return response;
      });
    })
  );
});
