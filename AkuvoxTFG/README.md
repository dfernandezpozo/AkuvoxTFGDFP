# Akuvox Control Panel

Panel de control web (PWA) para gestionar dispositivos Akuvox: usuarios, horarios y
logs de puerta/llamadas. El backend (FastAPI) actúa de proxy entre el navegador y el
firmware de cada dispositivo, y sirve también el frontend estático.

```
Browser → FastAPI (app/routers) → AkuvoxClient (app/services) → Dispositivo Akuvox
                  ↕
               SQLite (app/db) — catálogo de dispositivos
```

## Estructura del proyecto

```
backend/
  run.py                     # Entrypoint: arranca uvicorn (app.main:app)
  requirements.txt
  .env / .env.example        # Credenciales admin, SECRET_KEY, expiración del token
  panel.db                   # SQLite (catálogo de dispositivos)
  app/
    main.py                  # Crea la app FastAPI, CORS, incluye routers, sirve estáticos
    core/
      auth.py                # Autenticación JWT (login, token, dependencia get_current_user)
    db/
      database.py            # Conexión SQLite: DB_PATH, init_db(), get_conn()
      devices.py             # CRUD del catálogo de dispositivos
    models/
      schemas.py             # Modelos Pydantic (DeviceIn, UserIn, ScheduleIn, ...)
    services/
      akuvox_client.py       # Cliente HTTP asíncrono del firmware Akuvox
    routers/
      deps.py                # Dependencias compartidas (Auth, get_client, errores)
      auth.py                # /api/auth/* y /api/health
      devices.py             # /api/devices (CRUD + ping)
      users.py               # /api/devices/{id}/users
      logs.py                # /api/devices/{id}/logs/* (sistema, llamadas, puertas)
      schedules.py           # /api/devices/{id}/schedules
  tests/
    test_schedule.py         # Script manual de prueba contra un dispositivo real

frontend/
  index.html                 # Estructura del panel + orden de carga de scripts
  manifest.json              # Manifest PWA
  sw.js                      # Service Worker (cache-first de estáticos)
  css/
    styles.css
  assets/icons/              # Logos / iconos PWA
  js/
    core/                    # Base compartida
      config.js              # Estado global (state), constantes, helpers $ / $$
      api.js                 # Cliente HTTP del frontend (inyecta el JWT)
      utils.js               # toast, modales, escapeHtml, confirm...
      pagination.js          # Paginado de tablas
    features/                # Una funcionalidad/vista por archivo
      auth.js                # Login / logout / init de sesión
      devices.js             # Selector de dispositivo + pestañas
      dashboard.js           # Tarjetas, gráfico y últimos accesos
      users.js               # Tabla de usuarios + toggle de acceso
      schedule-copy.js       # Helper: replicar un horario en otro dispositivo
      users-csv.js           # Importar / exportar usuarios (CSV)
      user-form.js           # Formulario de usuario + alta/edición/borrado
      doors.js               # Logs de eventos de puerta
      schedules.js           # CRUD de horarios
      devices-admin.js       # Tabla de dispositivos (solo admin)
    components/              # Widgets reutilizables
      datepicker.js
      timepicker.js
    main.js                  # Arranque (init), exports a window.*, toggle de tema
```

> **Nota sobre el frontend:** los scripts NO son módulos ES; comparten un único
> ámbito global y se cargan en el orden definido en `index.html`. `main.js` va
> siempre el último porque llama a `init()` y expone funciones a `window.*` para los
> `onclick` del HTML generado dinámicamente.

## Cómo ejecutar

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # opcional pero recomendado
pip install -r requirements.txt
python run.py
```

El servidor queda en `http://localhost:8001`:
- `/`            → panel web
- `/api/...`     → API REST (JWT Bearer, salvo `/api/auth/login`)
- `/docs`        → documentación interactiva (Swagger)

Las credenciales de acceso se configuran en `backend/.env`
(`ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SECRET_KEY`, `TOKEN_EXPIRE_HOURS`).

## Rutas estáticas servidas por el backend

| URL                       | Carpeta                    |
|---------------------------|----------------------------|
| `/static/css/...`         | `frontend/css`             |
| `/static/js/...`          | `frontend/js`              |
| `/static/index.html`, `/` | `frontend/index.html`      |
| `/icons/...`              | `frontend/assets/icons`    |
| `/sw.js`, `/manifest.json`| `frontend/`                |
