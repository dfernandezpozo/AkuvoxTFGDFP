"""
@module routers.schedules
@description Endpoints CRUD de horarios sobre el firmware del dispositivo Akuvox.

@note Tipos reales del firmware Akuvox:
      Type=0 -> Por fecha (DateStart/DateEnd en formato YYYYMMDD)
      Type=1 -> Semanal (días de la semana)
      Type=2 -> Diario (todos los días, sin días ni fechas)
"""
from fastapi import APIRouter

from app.models import ScheduleIn
from app.services import AkuvoxError
from .deps import Auth, get_client, handle_akuvox_error

router = APIRouter(prefix="/api/devices", tags=["schedules"])


@router.get("/{did}/schedules")
async def schedules_list(did: int, user: str = Auth):
    try:
        client = get_client(did)
        result = await client.call("schedule", "get")
        items = result.get("data", {}).get("item", [])
        return {"schedules": items, "count": len(items)}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.post("/{did}/schedules")
async def schedules_create(did: int, payload: ScheduleIn, user: str = Auth):
    try:
        client = get_client(did)
        # Type=2 -> Diario (todos los días)
        all_days = payload.type == "2"
        # El firmware espera fechas sin guiones: YYYYMMDD
        date_start = (payload.date_start or "").replace("-", "")
        date_end   = (payload.date_end   or "").replace("-", "")
        item = {
            "Name": payload.name, "Type": payload.type, "SourceType": "1",
            "DateStart": date_start, "DateEnd": date_end,
            "Sun":  "1" if all_days or "sun" in (payload.days or []) else "0",
            "Mon":  "1" if all_days or "mon" in (payload.days or []) else "0",
            "Tue":  "1" if all_days or "tue" in (payload.days or []) else "0",
            "Wed":  "1" if all_days or "wed" in (payload.days or []) else "0",
            "Thur": "1" if all_days or "thu" in (payload.days or []) else "0",
            "Fri":  "1" if all_days or "fri" in (payload.days or []) else "0",
            "Sat":  "1" if all_days or "sat" in (payload.days or []) else "0",
            "TimeStart": payload.time_start, "TimeEnd": payload.time_end,
        }
        result = await client.call("schedule", "add", {"item": [item]})
        return {"ok": True, "data": result.get("data", {})}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.put("/{did}/schedules/{sid}")
async def schedules_update(did: int, sid: str, payload: ScheduleIn, user: str = Auth):
    try:
        client = get_client(did)
        all_days = payload.type == "2"
        date_start = (payload.date_start or "").replace("-", "")
        date_end   = (payload.date_end   or "").replace("-", "")
        item = {
            "ID": sid, "Name": payload.name, "Type": payload.type,
            "DateStart": date_start, "DateEnd": date_end,
            "Sun":  "1" if all_days or "sun" in (payload.days or []) else "0",
            "Mon":  "1" if all_days or "mon" in (payload.days or []) else "0",
            "Tue":  "1" if all_days or "tue" in (payload.days or []) else "0",
            "Wed":  "1" if all_days or "wed" in (payload.days or []) else "0",
            "Thur": "1" if all_days or "thu" in (payload.days or []) else "0",
            "Fri":  "1" if all_days or "fri" in (payload.days or []) else "0",
            "Sat":  "1" if all_days or "sat" in (payload.days or []) else "0",
            "TimeStart": payload.time_start, "TimeEnd": payload.time_end,
        }
        result = await client.call("schedule", "set", {"item": [item]})
        return {"ok": True, "data": result.get("data", {})}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.delete("/{did}/schedules/{sid}")
async def schedules_delete(did: int, sid: str, user: str = Auth):
    try:
        client = get_client(did)
        await client.call("schedule", "del", {"item": [{"ID": sid}]})
        return {"ok": True}
    except AkuvoxError as e:
        handle_akuvox_error(e)


@router.delete("/{did}/schedules")
async def schedules_clear(did: int, user: str = Auth):
    try:
        client = get_client(did)
        await client.call("schedule", "clear")
        return {"ok": True}
    except AkuvoxError as e:
        handle_akuvox_error(e)
