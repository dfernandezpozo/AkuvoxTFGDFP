"""
@module routers.devices
@description Endpoints CRUD del catálogo de dispositivos Akuvox + ping de conexión.
"""
from fastapi import APIRouter, HTTPException

from app import db
from app.models import DeviceIn
from app.services import AkuvoxError
from .deps import Auth, get_client

router = APIRouter(prefix="/api/devices", tags=["devices"])


@router.get("")
def devices_list(user: str = Auth):
    return {"devices": db.list_devices()}


@router.get("/{did}")
def devices_get(did: int, user: str = Auth):
    d = db.get_device(did)
    if not d:
        raise HTTPException(404, "Dispositivo no encontrado")
    return d


@router.post("")
def devices_create(payload: DeviceIn, user: str = Auth):
    if not payload.password:
        raise HTTPException(400, "La contraseña es obligatoria al crear")
    existing = db.get_device_by_host(payload.host)
    if existing:
        raise HTTPException(409, f"Ya existe un dispositivo con la IP '{payload.host}' ('{existing['name']}')")
    return db.create_device(
        payload.name, payload.host, payload.port, payload.scheme,
        payload.username, payload.password, payload.auth_mode, payload.timeout,
    )


@router.put("/{did}")
def devices_update(did: int, payload: DeviceIn, user: str = Auth):
    existing = db.get_device_by_host(payload.host, exclude_id=did)
    if existing:
        raise HTTPException(409, f"Ya existe un dispositivo con la IP '{payload.host}' ('{existing['name']}')")
    updated = db.update_device(
        did, payload.name, payload.host, payload.port, payload.scheme,
        payload.username, payload.password, payload.auth_mode, payload.timeout,
    )
    if not updated:
        raise HTTPException(404, "Dispositivo no encontrado")
    return updated


@router.delete("/{did}")
def devices_delete(did: int, user: str = Auth):
    if not db.delete_device(did):
        raise HTTPException(404, "Dispositivo no encontrado")
    return {"ok": True}


@router.get("/{did}/ping")
async def devices_ping(did: int, user: str = Auth):
    try:
        client = get_client(did)
        result = await client.call("user", "info")
        return {"connected": True, "data": result.get("data", {})}
    except HTTPException:
        raise
    except AkuvoxError as e:
        return {"connected": False, "error": e.message}
