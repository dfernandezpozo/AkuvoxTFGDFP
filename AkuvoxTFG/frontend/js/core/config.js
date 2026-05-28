/**
 * @module app
 * @description Lógica principal del frontend del panel Akubox.
 *              SPA (Single Page Application) en JavaScript vanilla que gestiona:
 *              - Autenticación y sesión JWT
 *              - Navegación entre vistas (usuarios, horarios, logs, dispositivos)
 *              - CRUD de usuarios con sincronización multi-dispositivo
 *              - Toggle de acceso con propagación automática a todos los dispositivos
 *              - Importación/exportación de usuarios en CSV y JSON
 *              - Logs de puerta y llamadas con filtros
 *
 * @state {Object} state - Estado global de la aplicación (ver inicialización)
 * @requires api.js
 */

// ============================================================
// Akuvox Control Panel v2
// ============================================================
const state = {
  devices: [], currentDeviceId: null,
  users: [], usersFiltered: [], usersPage: 1,
  /** @type {Array}   schedules        - Horarios del dispositivo activo */
  schedules: [],
  doors: [], doorsFiltered: [], doorsPage: 1,
  schedulesPage: 1,
  currentUser: null,
  userDeviceMap: new Map(), // PIN → [deviceId, ...]
};

const PAGE_SIZE   = 20;
const STORAGE_KEY = 'akuvox_panel_current_device';
const TOKEN_KEY   = 'akuvox_token';

const $  = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

