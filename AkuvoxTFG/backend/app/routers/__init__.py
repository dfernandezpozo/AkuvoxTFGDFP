"""
@package routers
@description Routers de la API REST agrupados por recurso. Cada módulo define un
             APIRouter que main.py incluye en la aplicación FastAPI.

@layout
    deps.py       -> dependencias compartidas (Auth, get_client, handle_akuvox_error)
    auth.py       -> /api/auth/* y /api/health
    devices.py    -> /api/devices (CRUD + ping)
    users.py      -> /api/devices/{did}/users
    logs.py       -> /api/devices/{did}/logs/*
    schedules.py  -> /api/devices/{did}/schedules
"""
from . import auth, devices, users, logs, schedules

__all__ = ["auth", "devices", "users", "logs", "schedules"]
