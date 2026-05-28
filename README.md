# Akubox — Panel de Control Akuvox

> Panel web multi-dispositivo para gestionar sistemas de control de acceso **Akuvox**. Usuarios, horarios, logs de puerta y llamadas, todo desde una interfaz única.

![Python](https://img.shields.io/badge/Python-3.13+-3776AB?style=flat&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat&logo=fastapi&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-local-003B57?style=flat&logo=sqlite&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-ready-5A0FC8?style=flat&logo=pwa&logoColor=white)

---

## Índice

- [Características](#características)
- [Stack técnico](#stack-técnico)
- [Requisitos](#requisitos)
- [Instalación](#instalación)
- [Configuración](#configuración)
- [Primer uso](#primer-uso)
- [Funcionalidades](#funcionalidades)
- [API REST](#api-rest)
- [Arquitectura](#arquitectura)
- [Notas de seguridad](#notas-de-seguridad)
- [Bugs conocidos y soluciones](#bugs-conocidos-y-soluciones)
- [Compatibilidad](#compatibilidad)

---

## Características

- 🏢 **Multi-dispositivo** — gestiona N dispositivos Akuvox desde un único panel
- 👤 **Gestión de usuarios** — crear, editar, borrar y sincronizar usuarios con tarjeta RFID, PIN y horario
- 📅 **Horarios** — horarios diarios, semanales o por rango de fechas, sincronizados directamente al dispositivo
- 📋 **Logs** — eventos de puerta y registro de llamadas con filtros por tipo, fecha y nombre
- 🔄 **Sincronización multi-dispositivo** — activar/desactivar acceso de un usuario se propaga automáticamente a todos los dispositivos donde está asignado
- 📲 **PWA** — instalable como app en móvil o escritorio, funciona offline para assets estáticos
- 🔐 **Autenticación JWT** — login con usuario/contraseña, token con expiración configurable
- 📤 **Importar / Exportar** — usuarios en CSV/JSON; logs exportables

---

## Stack técnico

| Capa | Tecnología |
|------|-----------|
| Backend | Python 3.13+, FastAPI, httpx, python-jose |
| Base de datos | SQLite (via módulo `sqlite3` nativo) |
| Frontend | HTML5 + CSS3 + JavaScript vanilla |
| Autenticación | JWT (HS256) |
| Comunicación con Akuvox | HTTP API con auth Basic o Digest |
| PWA | Service Worker + Web App Manifest |

---

## Requisitos

- Python **3.13** (recomendado; 3.11 o 3.12 también funcionan)
- Acceso de red al dispositivo Akuvox (misma LAN o VPN)
- El dispositivo Akuvox debe tener la **HTTP API habilitada** en su configuración

---

## Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/akubox.git
cd akubox
```

### 2. Crear entorno virtual e instalar dependencias

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\Activate.ps1

# Linux / macOS
source .venv/bin/activate

pip install -r requirements.txt
```

### 3. Configurar variables de entorno

Copia el archivo de ejemplo y edítalo:

```bash
cp .env.example .env
```

Edita `.env` con tus credenciales:

```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=tu_contraseña_segura
SECRET_KEY=genera_una_clave_aleatoria_larga
TOKEN_EXPIRE_HOURS=8
```

> **Generar SECRET_KEY segura:**
> ```bash
> python -c "import secrets; print(secrets.token_hex(32))"
> ```

### 4. Arrancar el servidor

```bash
python run.py
```

O equivalente con uvicorn directamente:

```bash
python -m uvicorn app.main:app --host 0.0.0.0 --port 8001 --reload
```

Abre el navegador en **http://localhost:8001**

> ⚠️ Deja la terminal abierta mientras uses el panel — cerrarla detiene el servidor.

---

## Configuración

### Variables de entorno (`.env`)

| Variable | Descripción | Valor por defecto |
|----------|-------------|-------------------|
| `ADMIN_USERNAME` | Usuario del panel | `admin` |
| `ADMIN_PASSWORD` | Contraseña del panel | `admin1234` |
| `SECRET_KEY` | Clave secreta para firmar JWT | generada aleatoriamente |
| `TOKEN_EXPIRE_HOURS` | Horas de validez del token | `8` |

### Allowlist del dispositivo Akuvox

El Akuvox tiene un modo de autorización en *Setting → HTTP API*:

- **Basic** — cualquier IP puede conectarse (recomendado para desarrollo)
- **Allowlist** — solo las IPs añadidas explícitamente pueden conectarse

Si el dispositivo devuelve **403 Forbidden**, añade la IP del servidor donde corre el backend a la Allowlist del Akuvox, o cambia el modo a Basic.

---

## Primer uso

1. Accede a **http://localhost:8001** e introduce tus credenciales
2. Ve a la pestaña **Dispositivos** (solo visible para administradores)
3. Pulsa **+ Añadir dispositivo** y rellena:
   - **Nombre** — identificador descriptivo (ej: "Puerta principal")
   - **IP / Host** — dirección del Akuvox en la red (ej: `192.168.1.100`)
   - **Puerto** — normalmente `80` (HTTP) o `443` (HTTPS)
   - **Usuario y contraseña** — credenciales del Akuvox
   - **Modo auth** — `basic` o `digest` según la configuración del dispositivo
   - **Timeout** — segundos de espera por respuesta (recomendado: `30`)
4. El dispositivo queda seleccionado automáticamente
5. Navega a **Usuarios**, **Horarios** o **Logs** — todo opera sobre el dispositivo seleccionado
6. Para cambiar de dispositivo, usa el selector en la barra superior

---

## Funcionalidades

### Usuarios

- Listar todos los usuarios registrados en el dispositivo
- Crear usuario con: nombre, código de tarjeta RFID, PIN privado, pisos, relay y horario asignado
- Editar cualquier campo de un usuario existente
- Activar / desactivar acceso con toggle — **se propaga automáticamente a todos los dispositivos** donde el usuario existe
- Escanear tarjeta RFID directamente desde el panel (el dispositivo entra en modo scan)
- Borrar usuarios individuales o múltiples a la vez
- Importar usuarios desde CSV o JSON
- Exportar lista de usuarios

### Horarios

- Listar horarios del dispositivo seleccionado
- Crear horarios con tres modos:
  - **Diario** — activo todos los días en el rango horario indicado
  - **Semanal** — activo solo los días de la semana seleccionados
  - **Por fechas** — activo entre una fecha de inicio y fin
- Editar y borrar horarios
- Los horarios se sincronizan directamente con el firmware del Akuvox

> ⚠️ Al crear un horario de tipo **Semanal**, asegúrate de marcar al menos un día — si todos los días están a `0`, el horario bloqueará el acceso siempre.

### Logs — Eventos de puerta

- Ver todos los eventos de acceso: nombre, código de tarjeta, fecha/hora y estado (OK / FALLO)
- Filtrar por tipo, rango de fechas y nombre/código
- Borrar eventos individuales o limpiar todo el historial
- Exportar logs

### Logs — Llamadas

- Registro de llamadas entrantes y salidas del videoportero
- Filtro por tipo de llamada
- Borrar llamadas individuales o por tipo

### Dispositivos

- CRUD completo de dispositivos desde el panel
- Ping en tiempo real para comprobar conectividad
- Detección de IP duplicada al crear o editar

---

## API REST

El backend expone una API REST completa documentada en **http://localhost:8001/docs** (Swagger UI interactivo).

### Autenticación

```http
POST /api/auth/login
Content-Type: application/json

{ "username": "admin", "password": "tu_contraseña" }
```

Todas las demás rutas requieren el header:
```http
Authorization: Bearer <token>
```

### Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| `POST` | `/api/auth/login` | Login, devuelve JWT |
| `GET` | `/api/auth/me` | Usuario autenticado |
| `GET` | `/api/health` | Estado del servicio |
| `GET` | `/api/devices` | Lista dispositivos |
| `POST` | `/api/devices` | Crear dispositivo |
| `PUT` | `/api/devices/{id}` | Editar dispositivo |
| `DELETE` | `/api/devices/{id}` | Borrar dispositivo |
| `GET` | `/api/devices/{id}/ping` | Comprobar conectividad |
| `GET` | `/api/devices/{id}/users` | Listar usuarios |
| `POST` | `/api/devices/{id}/users` | Crear usuario |
| `PUT` | `/api/devices/{id}/users/{uid}` | Editar usuario |
| `DELETE` | `/api/devices/{id}/users` | Borrar usuarios |
| `DELETE` | `/api/devices/{id}/users/all` | Borrar todos los usuarios |
| `POST` | `/api/devices/{id}/users/scan` | Escanear tarjeta RFID |
| `GET` | `/api/devices/{id}/logs/doors` | Eventos de puerta |
| `DELETE` | `/api/devices/{id}/logs/doors/{eid}` | Borrar evento |
| `DELETE` | `/api/devices/{id}/logs/doors` | Limpiar todos los eventos |
| `GET` | `/api/devices/{id}/logs/calls` | Registro de llamadas |
| `DELETE` | `/api/devices/{id}/logs/calls/{cid}` | Borrar llamada |
| `DELETE` | `/api/devices/{id}/logs/calls` | Limpiar llamadas |
| `GET` | `/api/devices/{id}/logs/system/level` | Nivel de log del sistema |
| `PUT` | `/api/devices/{id}/logs/system/level` | Cambiar nivel de log |
| `GET` | `/api/devices/{id}/schedules` | Listar horarios |
| `POST` | `/api/devices/{id}/schedules` | Crear horario |
| `PUT` | `/api/devices/{id}/schedules/{sid}` | Editar horario |
| `DELETE` | `/api/devices/{id}/schedules/{sid}` | Borrar horario |
| `DELETE` | `/api/devices/{id}/schedules` | Limpiar todos los horarios |

---

## Arquitectura

```
akuvoxTFG/
├── backend/
│   ├── run.py                     # Entrypoint: arranca uvicorn
│   ├── requirements.txt
│   ├── .env                       # Variables de entorno (no subir a git)
│   ├── .env.example
│   ├── panel.db                   # SQLite local (creada en el primer arranque)
│   ├── app/
│   │   ├── main.py                # App FastAPI, routers, estáticos
│   │   ├── core/
│   │   │   └── auth.py            # Autenticación JWT
│   │   ├── db/
│   │   │   ├── database.py        # Conexión SQLite (init_db, get_conn)
│   │   │   └── devices.py         # CRUD del catálogo de dispositivos
│   │   ├── models/
│   │   │   └── schemas.py         # Modelos Pydantic
│   │   ├── services/
│   │   │   └── akuvox_client.py   # Cliente HTTP hacia los dispositivos Akuvox
│   │   └── routers/
│   │       ├── deps.py            # Dependencias compartidas (Auth, get_client)
│   │       ├── auth.py            # /api/auth/* y /api/health
│   │       ├── devices.py         # /api/devices
│   │       ├── users.py           # /api/devices/{id}/users
│   │       ├── logs.py            # /api/devices/{id}/logs/*
│   │       └── schedules.py       # /api/devices/{id}/schedules
│   └── tests/
│       └── test_schedule.py       # Script de prueba de horarios
└── frontend/
    ├── index.html                 # Estructura principal del panel
    ├── manifest.json              # Web App Manifest
    ├── sw.js                      # Service Worker (PWA)
    ├── css/
    │   └── styles.css             # Estilos (light + dark theme)
    ├── assets/icons/              # Logos e iconos PWA
    └── js/
        ├── main.js                # Arranque, exports a window.*, tema
        ├── core/                  # config.js, api.js, utils.js, pagination.js
        ├── features/              # Una vista/funcionalidad por archivo
        └── components/            # datepicker.js, timepicker.js
```

El frontend es servido directamente por FastAPI en `/static/`, por lo que **no se necesita servidor web adicional** ni proceso de build. Todo corre desde el mismo servidor en el puerto 8001.

---

## Notas de seguridad

- Las credenciales del panel se configuran en `.env` — **nunca subas este archivo a git** (ya está en `.gitignore`)
- Las contraseñas de los dispositivos Akuvox se almacenan en SQLite en texto plano — para entornos de producción se recomienda cifrarlas o usar un secrets manager
- El token JWT expira según `TOKEN_EXPIRE_HOURS` (por defecto 8 horas)
- En producción, sirve el panel detrás de HTTPS (nginx, Caddy, etc.) para evitar que las credenciales viajen en claro

---

## Bugs conocidos y soluciones

### CardCode con tabulador (`\t`)

Algunos firmwares Akuvox guardan el código de tarjeta con un carácter tabulador al inicio (`\t045DFF1A225281`). El backend limpia este carácter automáticamente con `.strip()` al leer y al escribir usuarios, por lo que la tarjeta funciona correctamente aunque el firmware lo devuelva así.

### Service Worker bloqueando llamadas API

En versiones anteriores el Service Worker interceptaba las peticiones `/api/` con `e.respondWith(fetch(e.request))`, lo que causaba `ERR_FAILED` en Chrome/Edge. La solución es no llamar a `e.respondWith()` para rutas de API, dejando que el navegador las gestione directamente.

### Timeout en operaciones con horario

Crear un usuario con horario asignado realiza 3 llamadas encadenadas al dispositivo (add → get → set). El timeout por defecto se ha subido a **30 segundos** para evitar 504 en dispositivos lentos.

---

## Compatibilidad

Probado con los siguientes modelos Akuvox:

- **A02S** (alimentación PoE 802.3at o 12V DC)
- R20A, R29 y similares con HTTP API habilitada

> El panel usa la HTTP API estándar de Akuvox (`POST /api/` con `target` + `action`), por lo que debería ser compatible con cualquier modelo que implemente dicha API.

---

## Licencia

MIT — libre para uso personal y comercial.
