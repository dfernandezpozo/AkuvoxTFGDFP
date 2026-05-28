"""
@module db.database
@description Conexión y arranque de la base de datos SQLite local (panel.db).
             Contiene el path de la BD, el inicializador de tablas (init_db) y
             el context manager get_conn(). El CRUD de dispositivos vive en
             db/devices.py.

@schema devices
    id          INTEGER PK  Identificador autoincremental
    name        TEXT        Nombre descriptivo (ej: "Puerta principal")
    host        TEXT        IP o hostname del dispositivo
    port        INTEGER     Puerto HTTP/HTTPS (default 80)
    scheme      TEXT        Protocolo: "http" o "https" (default "http")
    username    TEXT        Usuario para autenticarse en el Akuvox
    password    TEXT        Contraseña (texto plano — ver notas de seguridad)
    auth_mode   TEXT        Modo de auth: "basic" o "digest" (default "basic")
    timeout     INTEGER     Segundos de espera por respuesta (default 30)
    created_at  TEXT        Timestamp de creación (CURRENT_TIMESTAMP)
"""
import sqlite3
from pathlib import Path
from contextlib import contextmanager

# panel.db vive en la raíz del backend (junto a run.py), no dentro del paquete app/.
DB_PATH = Path(__file__).resolve().parents[2] / "panel.db"

def init_db():
    """
    @function init_db
    @description Inicializa la base de datos creando las tablas si no existen.
                 Se llama automáticamente en el evento startup de FastAPI.
                 Es idempotente: no destruye datos si las tablas ya existen.
    """
    with get_conn() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS devices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                host TEXT NOT NULL,
                port INTEGER DEFAULT 80,
                scheme TEXT DEFAULT 'http',
                username TEXT NOT NULL,
                password TEXT NOT NULL,
                auth_mode TEXT DEFAULT 'basic',
                timeout INTEGER DEFAULT 10,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.commit()


@contextmanager
def get_conn():
    """
    @function get_conn
    @description Context manager que abre y cierra la conexión SQLite de forma segura.
                 Activa foreign keys y usa Row factory para acceder a columnas por nombre.

    @yields {sqlite3.Connection} Conexión activa a panel.db

    @example
        with get_conn() as conn:
            rows = conn.execute("SELECT * FROM devices").fetchall()
    """
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
    finally:
        conn.close()

