"""
@module routers.deps
@description Dependencias y helpers compartidos por todos los routers de la API.
             Centraliza la dependencia de autenticación (Auth), el helper que
             construye el AkuvoxClient de un dispositivo (get_client) y el
             traductor de errores del dispositivo a HTTPException.
"""
from fastapi import Depends, HTTPException

from app import db
from app.core import get_current_user
from app.services import AkuvoxClient, AkuvoxError

# Dependencia reutilizable: protege las rutas con JWT Bearer.
# Uso: def endpoint(..., user: str = Auth)
Auth = Depends(get_current_user)


def handle_akuvox_error(e: AkuvoxError):
    """
    @function handle_akuvox_error
    @description Relanza un AkuvoxError como HTTPException de FastAPI conservando
                 el código de estado y el mensaje original del dispositivo.

    @param {AkuvoxError} e  Error de comunicación con el firmware Akuvox
    @throws {HTTPException}
    """
    raise HTTPException(status_code=e.status_code, detail=e.message)


def get_client(device_id: int) -> AkuvoxClient:
    """
    @function get_client
    @description Obtiene un dispositivo de la BD y construye su AkuvoxClient.
                 Lanza 404 si el dispositivo no existe en el catálogo local.

    @param {int} device_id  ID del dispositivo en la BD local

    @returns {AkuvoxClient} Cliente HTTP listo para hacer llamadas al firmware

    @throws {HTTPException} 404 si el dispositivo no existe
    """
    device = db.get_device(device_id, with_password=True)
    if not device:
        raise HTTPException(404, f"Dispositivo {device_id} no encontrado")
    return AkuvoxClient.from_device(device)
