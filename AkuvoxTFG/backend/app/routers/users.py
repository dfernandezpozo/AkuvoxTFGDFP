"""
@module routers.users
@description Endpoints de gestión de usuarios sobre el firmware de un dispositivo Akuvox:
             listar, añadir, editar, borrar (uno/varios/todos) y escanear RFID.
"""
from fastapi import APIRouter

from app.models import UserIn, UserDelete
from app.services import AkuvoxError
from .deps import Auth, get_client, handle_akuvox_error

router = APIRouter(prefix="/api/devices", tags=["users"])


@router.get("/{did}/users")
async def users_list(did: int, user: str = Auth):
    """
    @endpoint GET /api/devices/{did}/users
    @description Obtiene todos los usuarios registrados en el dispositivo.
                 Limpia automáticamente el carácter tabulador (\t) que algunos
                 firmwares Akuvox insertan al inicio del CardCode.

    @param {int} did  ID del dispositivo

    @returns {{ users: list, count: int }}
    """
    try:
        client = get_client(did)
        result = await client.call("user", "get", {"SourceType": "All"})
        items = result.get("data", {}).get("item", [])
        # Limpiar tabuladores/espacios del CardCode (bug del firmware Akuvox)
        for u in items:
            if u.get("CardCode"):
                u["CardCode"] = u["CardCode"].strip()
        return {"users": items, "count": len(items)}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.post("/{did}/users")
async def users_add(did: int, user_in: UserIn, user: str = Auth):
    try:
        client = get_client(did)
        item = user_in.model_dump(exclude_none=True)
        if not item.get("ID"):
            item["ID"] = item["UserID"]
        await client.call("user", "add", {"item": [item]})
        # El Akuvox ignora ScheduleRelay en add
        # Obtenemos el ID interno real y hacemos set
        if item.get("ScheduleRelay"):
            result = await client.call("user", "get", {"SourceType": "All"})
            users = result.get("data", {}).get("item", [])
            real_user = next((u for u in users if str(u.get("UserID")) == str(item["UserID"])), None)
            if real_user:
                set_item = {
                    "ID": real_user["ID"],
                    "UserID": str(item["UserID"]),
                    "Name": item.get("Name", ""),
                    "CardCode": item.get("CardCode", ""),
                    "PrivatePIN": item.get("PrivatePIN", ""),
                    "LiftFloorNum": item.get("LiftFloorNum", "1"),
                    "Type": item.get("Type", "0"),
                    "WebRelay": item.get("WebRelay", "1"),
                    "ScheduleRelay": item.get("ScheduleRelay", ""),
                    "ScheduleSRelay": "",
                    "RelayScheduleActivationPermission": item.get("RelayScheduleActivationPermission", "1"),
                    "LockDownByPass": "-1",
                }
                await client.call("user", "set", {"item": [set_item]})
            else:
                pass  # usuario no encontrado tras add, se ignora el set

        return {"ok": True, "user": item}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.put("/{did}/users/{user_id}")
async def users_set(did: int, user_id: str, user_in: UserIn, user: str = Auth):
    """
    @endpoint PUT /api/devices/{did}/users/{user_id}
    @description Actualiza los datos de un usuario existente en el dispositivo.
                 También usado por el toggle de acceso: activo=ScheduleRelay "1001-1",
                 desactivado=ScheduleRelay "1002-1" con RelayScheduleActivationPermission "0".

    @param {int} did      ID del dispositivo
    @param {str} user_id  UserID del usuario a modificar
    @body {UserIn}        Nuevos datos del usuario

    @returns {{ ok: bool, user: dict }}
    """
    try:
        client = get_client(did)
        item = user_in.model_dump(exclude_none=True)
        item["UserID"] = user_id
        item["ID"] = user_id
        # Limpiar tabuladores/espacios del CardCode
        if item.get("CardCode"):
            item["CardCode"] = item["CardCode"].strip()
        await client.call("user", "set", {"item": [item]})
        return {"ok": True, "user": item}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.delete("/{did}/users")
async def users_delete(did: int, payload: UserDelete, user: str = Auth):
    try:
        client = get_client(did)
        items = [{"ID": uid} for uid in payload.ids]
        await client.call("user", "del", {"item": items})
        return {"ok": True, "deleted": payload.ids}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.delete("/{did}/users/all")
async def users_clear(did: int, user: str = Auth):
    try:
        client = get_client(did)
        await client.call("user", "clear")
        return {"ok": True}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.post("/{did}/users/scan")
async def users_scan(did: int, user: str = Auth):
    try:
        client = get_client(did)
        result = await client.call("user", "scan")
        return {"rf_code": result.get("data", {}).get("RFCode", "")}
    except AkuvoxError as e:
        handle_akuvox_error(e)
