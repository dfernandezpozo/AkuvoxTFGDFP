"""
@package db
@description Capa de datos del panel. Reexporta la API pública para que el resto
             del código pueda importar de forma sencilla:

    from app import db
    db.init_db()
    device = db.get_device(1, with_password=True)

@layout
    database.py  -> conexión SQLite (DB_PATH, init_db, get_conn)
    devices.py   -> CRUD del catálogo de dispositivos
"""
from .database import DB_PATH, init_db, get_conn
from .devices import (
    list_devices,
    get_device,
    get_device_by_host,
    create_device,
    update_device,
    delete_device,
)

__all__ = [
    "DB_PATH", "init_db", "get_conn",
    "list_devices", "get_device", "get_device_by_host",
    "create_device", "update_device", "delete_device",
]
