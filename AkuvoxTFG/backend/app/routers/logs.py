"""
@module routers.logs
@description Endpoints de logs del dispositivo Akuvox:
             - Nivel de log del sistema (get/set)
             - Registro de llamadas (listar/borrar/limpiar)
             - Registro de eventos de puerta (listar/borrar/limpiar)
"""
from fastapi import APIRouter

from app.models import LogLevel
from app.services import AkuvoxError
from .deps import Auth, get_client, handle_akuvox_error

router = APIRouter(prefix="/api/devices", tags=["logs"])


# ============================================================
# LOGS — SISTEMA
# ============================================================
@router.get("/{did}/logs/system/level")
async def log_level_get(did: int, user: str = Auth):
    try:
        client = get_client(did)
        result = await client.call("log", "get")
        level = result.get("data", {}).get("Config.Settings.LOGLEVEL.Level", "3")
        return {"level": int(level)}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.put("/{did}/logs/system/level")
async def log_level_set(did: int, payload: LogLevel, user: str = Auth):
    try:
        client = get_client(did)
        await client.call("log", "set", {"Config.Settings.LOGLEVEL.Level": str(payload.level)})
        return {"ok": True, "level": payload.level}
    except AkuvoxError as e:
        handle_akuvox_error(e)


# ============================================================
# LOGS — LLAMADAS
# ============================================================
@router.get("/{did}/logs/calls")
async def calllog_list(did: int, type: str | None = None, user: str = Auth):
    try:
        client = get_client(did)
        data = {"Type": type} if type else None
        result = await client.call("calllog", "get", data)
        items = result.get("data", {}).get("item", [])
        return {"calls": items, "count": len(items)}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.delete("/{did}/logs/calls/{call_id}")
async def calllog_del(did: int, call_id: str, user: str = Auth):
    try:
        client = get_client(did)
        await client.call("calllog", "del", {"ID": call_id})
        return {"ok": True}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.delete("/{did}/logs/calls")
async def calllog_clear(did: int, type: str = "All", user: str = Auth):
    try:
        client = get_client(did)
        await client.call("calllog", "clear", {"Type": type})
        return {"ok": True}
    except AkuvoxError as e:
        handle_akuvox_error(e)


# ============================================================
# LOGS — PUERTAS
# ============================================================
@router.get("/{did}/logs/doors")
async def doorlog_list(did: int, user: str = Auth):
    try:
        client = get_client(did)
        result = await client.call("doorlog", "get")
        items = result.get("data", {}).get("item", [])
        # Ordenar por fecha+hora+ID descendente (más reciente primero)
        def sort_key(e):
            try:
                return (e.get("Date", ""), e.get("Time", ""), int(e.get("ID", 0) or 0))
            except Exception:
                return ("", "", 0)
        items.sort(key=sort_key, reverse=True)
        return {"events": items, "count": len(items)}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.delete("/{did}/logs/doors/{event_id}")
async def doorlog_del(did: int, event_id: str, user: str = Auth):
    try:
        client = get_client(did)
        await client.call("doorlog", "del", {"ID": event_id})
        return {"ok": True}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.delete("/{did}/logs/doors")
async def doorlog_clear(did: int, user: str = Auth):
    try:
        client = get_client(did)
        await client.call("doorlog", "clear")
        return {"ok": True}
    except AkuvoxError as e:
        handle_akuvox_error(e)
