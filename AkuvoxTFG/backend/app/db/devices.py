"""
@module db.devices
@description Capa de acceso a datos del catálogo de dispositivos Akuvox (CRUD).
             Los usuarios y horarios NO se almacenan aquí; se leen y escriben
             directamente en el firmware del dispositivo vía HTTP API.
"""
from .database import get_conn


# ============================================================
# DEVICES — CRUD
# ============================================================

def list_devices() -> list[dict]:
    """
    @function list_devices
    @description Devuelve todos los dispositivos registrados ordenados por ID.
                 NO incluye la contraseña en el resultado por seguridad.

    @returns {list[dict]} Lista de dispositivos sin campo password
    """
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, name, host, port, scheme, username, auth_mode, timeout, created_at "
            "FROM devices ORDER BY id"
        ).fetchall()
        return [dict(r) for r in rows]


def get_device(did: int, with_password: bool = False) -> dict | None:
    """
    @function get_device
    @description Obtiene un dispositivo por su ID.

    @param {int} did            ID del dispositivo
    @param {bool} with_password Si True, incluye el campo password en el resultado.
                                Usar solo internamente para construir AkuvoxClient.

    @returns {dict|None} Datos del dispositivo, o None si no existe
    """
    with get_conn() as conn:
        if with_password:
            row = conn.execute("SELECT * FROM devices WHERE id = ?", (did,)).fetchone()
        else:
            row = conn.execute(
                "SELECT id, name, host, port, scheme, username, auth_mode, timeout, created_at "
                "FROM devices WHERE id = ?",
                (did,),
            ).fetchone()
        return dict(row) if row else None


def get_device_by_host(host: str, exclude_id: int = None) -> dict | None:
    """
    @function get_device_by_host
    @description Busca un dispositivo por su IP/host para detectar duplicados.
                 Permite excluir un ID concreto (útil al editar para no bloquearse a sí mismo).

    @param {str} host       IP o hostname a buscar
    @param {int} exclude_id ID a excluir de la búsqueda (opcional)

    @returns {dict|None} Dispositivo encontrado (id, name, host), o None si no hay duplicado
    """
    with get_conn() as conn:
        if exclude_id:
            row = conn.execute(
                "SELECT id, name, host FROM devices WHERE host = ? AND id != ?",
                (host, exclude_id),
            ).fetchone()
        else:
            row = conn.execute(
                "SELECT id, name, host FROM devices WHERE host = ?",
                (host,),
            ).fetchone()
        return dict(row) if row else None


def create_device(name, host, port, scheme, username, password, auth_mode, timeout) -> dict:
    """
    @function create_device
    @description Inserta un nuevo dispositivo en la base de datos.

    @param {str} name       Nombre descriptivo
    @param {str} host       IP o hostname
    @param {int} port       Puerto (80 o 443)
    @param {str} scheme     "http" o "https"
    @param {str} username   Usuario del Akuvox
    @param {str} password   Contraseña del Akuvox
    @param {str} auth_mode  "basic" o "digest"
    @param {int} timeout    Segundos de timeout

    @returns {dict} El dispositivo recién creado (sin password)
    """
    with get_conn() as conn:
        cur = conn.execute(
            """INSERT INTO devices (name, host, port, scheme, username, password, auth_mode, timeout)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (name, host, port, scheme, username, password, auth_mode, timeout),
        )
        conn.commit()
        return get_device(cur.lastrowid)


def update_device(did, name, host, port, scheme, username, password, auth_mode, timeout) -> dict | None:
    """
    @function update_device
    @description Actualiza los datos de un dispositivo existente.
                 Si password está vacío, conserva la contraseña anterior (no la sobreescribe).

    @param {int} did        ID del dispositivo a actualizar
    @param {str} name       Nuevo nombre
    @param {str} host       Nueva IP o hostname
    @param {int} port       Nuevo puerto
    @param {str} scheme     Nuevo esquema
    @param {str} username   Nuevo usuario
    @param {str} password   Nueva contraseña (si vacío, se mantiene la actual)
    @param {str} auth_mode  Nuevo modo de auth
    @param {int} timeout    Nuevo timeout

    @returns {dict|None} Dispositivo actualizado, o None si no existe
    """
    with get_conn() as conn:
        if password:
            conn.execute(
                """UPDATE devices SET name=?, host=?, port=?, scheme=?,
                                       username=?, password=?, auth_mode=?, timeout=?
                   WHERE id=?""",
                (name, host, port, scheme, username, password, auth_mode, timeout, did),
            )
        else:
            conn.execute(
                """UPDATE devices SET name=?, host=?, port=?, scheme=?,
                                       username=?, auth_mode=?, timeout=?
                   WHERE id=?""",
                (name, host, port, scheme, username, auth_mode, timeout, did),
            )
        conn.commit()
    return get_device(did)


def delete_device(did: int) -> bool:
    """
    @function delete_device
    @description Elimina un dispositivo de la base de datos por su ID.

    @param {int} did ID del dispositivo a eliminar

    @returns {bool} True si se eliminó correctamente, False si no existía
    """
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM devices WHERE id = ?", (did,))
        conn.commit()
