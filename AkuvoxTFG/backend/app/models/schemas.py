"""
@module models
@description Modelos Pydantic para validación y serialización de los payloads
             de entrada de la API REST del panel Akubox.
             Todos los modelos se usan como parámetros de body en los endpoints FastAPI.
"""
from pydantic import BaseModel, Field
from typing import Optional


class DeviceIn(BaseModel):
    """
    @class DeviceIn
    @description Payload para crear o editar un dispositivo Akuvox en el catálogo local.
                 Usado en POST /api/devices y PUT /api/devices/{id}.

    @param {str} name       Nombre descriptivo (ej: "Puerta principal")
    @param {str} host       IP o hostname del dispositivo (ej: "192.168.1.100")
    @param {int} port       Puerto HTTP/HTTPS (default 80)
    @param {str} scheme     Protocolo: "http" o "https" (default "http")
    @param {str} username   Usuario para autenticarse en el Akuvox
    @param {str} password   Contraseña (vacío en PUT significa "no cambiar")
    @param {str} auth_mode  Modo de auth: "basic" o "digest" (default "basic")
    @param {int} timeout    Segundos de timeout para peticiones (default 10)
    """
    name: str = Field(..., min_length=1, max_length=100)
    host: str = Field(..., min_length=1)
    port: int = 80
    scheme: str = "http"
    username: str
    password: str = ""
    auth_mode: str = "basic"
    timeout: int = 10


class UserIn(BaseModel):
    """
    @class UserIn
    @description Payload para crear o editar un usuario en un dispositivo Akuvox.
                 Usado en POST /api/devices/{id}/users y PUT /api/devices/{id}/users/{uid}.
                 Los campos siguen la nomenclatura del firmware Akuvox (PascalCase).

    @param {str}      UserID                          ID de usuario visible (ej: "1", "2"...)
    @param {str|None} ID                              ID interno del firmware (se asigna en edición)
    @param {str}      Name                            Nombre del usuario
    @param {str}      CardCode                        Código RFID de la tarjeta (hexadecimal)
    @param {str}      PrivatePIN                      PIN numérico de 6 dígitos
    @param {str}      FaceUrl                         URL de imagen facial (opcional)
    @param {str}      LiftFloorNum                    Pisos permitidos separados por ";" (ej: "1;2;3")
    @param {str}      ScheduleRelay                   ID de horario en formato "{DisplayID}-1"
                                                      "1001-1" = Always, "1002-1" = Never
    @param {str}      ScheduleSRelay                  Horario secundario (normalmente vacío)
    @param {str}      Type                            Tipo de usuario: "0" = normal
    @param {str}      WebRelay                        Relay web activo: "1" = sí
    @param {str}      RelayScheduleActivationPermission "1" = acceso activo, "0" = desactivado
    @param {str}      LockDownByPass                  "-1" = comportamiento por defecto
    @param {str|None} BlePairStatus                   Estado de emparejamiento BLE (opcional)
    @param {str|None} BleAuthCode                     Código de auth BLE (opcional)
    @param {str|None} BleValidTime                    Tiempo de validez BLE (opcional)
    """
    UserID: str
    ID: Optional[str] = None
    Name: str
    CardCode: Optional[str] = ""
    PrivatePIN: Optional[str] = ""
    FaceUrl: Optional[str] = ""
    LiftFloorNum: Optional[str] = ""
    ScheduleRelay: Optional[str] = "1001-1"
    ScheduleSRelay: Optional[str] = ""
    Type: Optional[str] = "0"
    WebRelay: Optional[str] = "1"
    RelayScheduleActivationPermission: Optional[str] = "1"
    LockDownByPass: Optional[str] = "-1"
    # --- BLE (Bluetooth Low Energy) ---
    BlePairStatus: Optional[str] = None
    BleAuthCode: Optional[str] = None
    BleValidTime: Optional[str] = None


class UserDelete(BaseModel):
    """
    @class UserDelete
    @description Payload para borrar uno o varios usuarios de un dispositivo.
                 Usado en DELETE /api/devices/{id}/users.

    @param {list[str]} ids Lista de IDs internos del firmware a eliminar
    """
    ids: list[str]


class LogLevel(BaseModel):
    """
    @class LogLevel
    @description Payload para cambiar el nivel de log del sistema del dispositivo.
                 Usado en PUT /api/devices/{id}/logs/system/level.

    @param {int} level Nivel de log entre 0 (mínimo) y 7 (máximo verbosidad)
    """
    level: int = Field(..., ge=0, le=7)


class ScheduleIn(BaseModel):
    """
    @class ScheduleIn
    @description Payload para crear o editar un horario en un dispositivo Akuvox.
                 Usado en POST /api/devices/{id}/schedules y PUT /api/devices/{id}/schedules/{sid}.

    @param {str}       name        Nombre del horario (ej: "Horario laboral")
    @param {str}       type        Tipo: "1"=Por fechas, "2"=Diario, "3"=Semanal (default "2")
    @param {list[str]} days        Días activos para type="3": ["mon","tue","wed","thu","fri","sat","sun"]
    @param {str}       date_start  Fecha inicio para type="1" (formato YYYY-MM-DD)
    @param {str}       date_end    Fecha fin para type="1"
    @param {str}       time_start  Hora de inicio en formato HH:MM (ej: "08:00")
    @param {str}       time_end    Hora de fin en formato HH:MM (ej: "20:00")

    @note Para type="3" (Semanal), asegúrate de incluir al menos un día en `days`.
          Si todos los días están vacíos, el horario bloqueará el acceso siempre.
    """
    name: str = Field(..., min_length=1, max_length=100)
    type: str = "2"        # "2"=Daily, "3"=Weekly, "1"=Por fecha
    days: list[str] = []   # usado cuando type="3": ["mon","tue","wed","thu","fri","sat","sun"]
    date_start: Optional[str] = ""
    date_end: Optional[str] = ""
    time_start: str = Field(..., pattern=r"^\d{2}:\d{2}$")
    time_end: str = Field(..., pattern=r"^\d{2}:\d{2}$")