"""
@module main
@description Backend principal del panel Akubox — FastAPI (multi-dispositivo).
             Crea la app, registra el middleware CORS, incluye los routers de la
             API REST (definidos en app/routers/) y sirve el frontend estático.

@architecture
    Browser → FastAPI (routers/) → AkuvoxClient (services/) → Dispositivo Akuvox
                     ↕
                  SQLite (db/) — catálogo de dispositivos

@auth      JWT Bearer (ver app/core/auth.py). Todas las rutas /api/* excepto
           /api/auth/login requieren: Authorization: Bearer <token>

@static    El frontend (HTML/CSS/JS) se sirve desde /static/ y / mediante
           StaticFiles y FileResponse — no se necesita servidor web adicional.
           Layout de estáticos:
               /static/css/...   -> frontend/css
               /static/js/...    -> frontend/js
               /icons/...        -> frontend/assets/icons
"""
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from app import db
from app.routers import auth, devices, users, logs, schedules

app = FastAPI(title="Akuvox Control Panel API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    db.init_db()


# ============================================================
# ROUTERS DE LA API
# ============================================================
app.include_router(auth.router)
app.include_router(devices.router)
app.include_router(users.router)
app.include_router(logs.router)
app.include_router(schedules.router)


# ============================================================
# FRONTEND ESTÁTICO
# ============================================================
# app/main.py -> parents[1] = backend/ -> ../frontend
FRONTEND_DIR = Path(__file__).resolve().parents[1].parent / "frontend"
ICONS_DIR    = FRONTEND_DIR / "assets" / "icons"

if FRONTEND_DIR.exists():
    app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")

    # Servir iconos PWA
    if ICONS_DIR.exists():
        app.mount("/icons", StaticFiles(directory=ICONS_DIR), name="icons")

    @app.get("/")
    def index():
        return FileResponse(FRONTEND_DIR / "index.html")

    # Service Worker debe servirse desde la raíz (scope /)
    @app.get("/sw.js")
    def service_worker():
        sw_path = FRONTEND_DIR / "sw.js"
        return FileResponse(sw_path, media_type="application/javascript",
                            headers={"Service-Worker-Allowed": "/"})

    # Manifest
    @app.get("/manifest.json")
    def manifest():
        return FileResponse(FRONTEND_DIR / "manifest.json",
                            media_type="application/manifest+json")
