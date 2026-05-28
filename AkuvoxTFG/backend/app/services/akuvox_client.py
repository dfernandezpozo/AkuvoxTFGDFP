"""
@module akuvox_client
@description Cliente HTTP asíncrono para comunicarse con el firmware de un dispositivo Akuvox.
             Encapsula la HTTP API de Akuvox: todas las operaciones (usuarios, horarios,
             logs...) se realizan mediante POST a /api/ con un payload JSON que contiene
             los campos "target" y "action".

@protocol
    Endpoint:  POST {scheme}://{host}:{port}/api/
    Auth:      HTTP Basic o Digest (configurable por dispositivo)
    Payload:   { "target": str, "action": str, "data": dict? }
    Respuesta: { "retcode": 0, "message": "OK", "data": {...} }

@example
    client = AkuvoxClient("192.168.1.100", "admin", "password")
    result = await client.call("user", "get", {"SourceType": "All"})
    users  = result["data"]["item"]
"""
import httpx
from typing import Any, Optional


class AkuvoxError(Exception):
    """
    @class AkuvoxError
    @description Excepción personalizada para errores de comunicación con el Akuvox.
                 Incluye un código HTTP para que FastAPI pueda relanzarlo como HTTPException.

    @param {str} message        Mensaje de error legible
    @param {int} status_code    Código HTTP asociado (default 500)
    @param {int|None} retcode   Código de retorno del firmware Akuvox (opcional)
    """
    def __init__(self, message: str, status_code: int = 500, retcode: Optional[int] = None):
        self.message = message
        self.status_code = status_code
        self.retcode = retcode
        super().__init__(message)


class AkuvoxClient:
    """
    @class AkuvoxClient
    @description Cliente HTTP para un único dispositivo Akuvox.
                 Cada instancia representa la conexión a un dispositivo concreto
                 con sus credenciales y configuración propias.

    @param {str} host       IP o hostname del dispositivo
    @param {str} username   Usuario para autenticarse
    @param {str} password   Contraseña
    @param {int} port       Puerto (default 80)
    @param {str} scheme     "http" o "https" (default "http")
    @param {str} auth_mode  "basic", "digest" o "none" (default "basic")
    @param {int} timeout    Segundos de espera por respuesta (default 30)
    """
    def __init__(self, host: str, username: str, password: str,
                 port: int = 80, scheme: str = "http",
                 auth_mode: str = "basic", timeout: int = 30):
        self.host = host
        self.port = port
        self.scheme = scheme
        self.username = username
        self.password = password
        self.auth_mode = (auth_mode or "basic").lower()
        self.timeout = float(timeout or 30)

    @classmethod
    def from_device(cls, device: dict) -> "AkuvoxClient":
        """
        @classmethod from_device
        @description Factory method que construye un AkuvoxClient a partir de un dict
                     de dispositivo tal como lo devuelve db.get_device(with_password=True).

        @param {dict} device Diccionario con campos: host, username, password,
                             port, scheme, auth_mode, timeout

        @returns {AkuvoxClient} Instancia lista para hacer llamadas
        """
        return cls(
            host=device["host"],
            username=device["username"],
            password=device["password"],
            port=device.get("port") or 80,
            scheme=device.get("scheme") or "http",
            auth_mode=device.get("auth_mode") or "basic",
            timeout=device.get("timeout") or 30,
        )

    @property
    def base_url(self) -> str:
        """
        @property base_url
        @description Construye la URL base del dispositivo omitiendo el puerto
                     cuando es el puerto estándar del protocolo (80/443).

        @returns {str} URL base sin barra final (ej: "http://192.168.1.100" o "https://host:8443")
        """
        if (self.scheme == "http" and self.port == 80) or (self.scheme == "https" and self.port == 443):
            return f"{self.scheme}://{self.host}"
        return f"{self.scheme}://{self.host}:{self.port}"

    def _auth(self):
        """
        @method _auth
        @description Devuelve el objeto de autenticación httpx apropiado según auth_mode.

        @returns {httpx.BasicAuth|httpx.DigestAuth|None}
        """
        if self.auth_mode == "digest":
            return httpx.DigestAuth(self.username, self.password)
        if self.auth_mode == "none":
            return None
        return httpx.BasicAuth(self.username, self.password)

    async def call(self, target: str, action: str, data: Optional[dict] = None) -> dict:
        """
        @method call
        @description Realiza una llamada a la HTTP API del firmware Akuvox.
                     Envía POST a /api/ con el payload estándar y valida la respuesta.

        @param {str}       target  Recurso a operar (ej: "user", "schedule", "doorlog", "calllog")
        @param {str}       action  Acción sobre el recurso (ej: "get", "add", "set", "del", "clear")
        @param {dict|None} data    Parámetros adicionales del payload (opcional)

        @returns {dict} Respuesta completa del firmware: { retcode, message, data, ... }

        @throws {AkuvoxError} 504 si se supera el timeout
        @throws {AkuvoxError} 503 si no se puede conectar (dispositivo apagado, IP incorrecta...)
        @throws {AkuvoxError} 502 si hay error HTTP genérico o respuesta no-JSON
        @throws {AkuvoxError} 401 si las credenciales son incorrectas
        @throws {AkuvoxError} 403 si la IP no está en la Allowlist del dispositivo
        @throws {AkuvoxError} 400 si el firmware devuelve message != "OK"

        @example
            # Obtener todos los usuarios
            result = await client.call("user", "get", {"SourceType": "All"})
            users = result["data"]["item"]

            # Crear un usuario
            await client.call("user", "add", {"item": [{"UserID": "5", "Name": "Ana", ...}]})

            # Borrar un horario
            await client.call("schedule", "del", {"item": [{"ID": "3"}]})
        """
        url = f"{self.base_url}/api/"
        payload: dict[str, Any] = {"target": target, "action": action}
        if data is not None:
            payload["data"] = data

        print(f"[Akuvox >>>] POST {url} | target={target} action={action} | data={data}")

        try:
            async with httpx.AsyncClient(timeout=self.timeout, verify=False) as client:
                resp = await client.post(url, json=payload, auth=self._auth())
        except httpx.TimeoutException:
            raise AkuvoxError(f"Timeout contactando con {self.host}", 504)
        except httpx.ConnectError:
            raise AkuvoxError(
                f"No se puede conectar con {self.base_url}. "
                "Revisa la IP y que el dispositivo esté accesible.", 503,
            )
        except httpx.HTTPError as e:
            raise AkuvoxError(f"Error HTTP: {e}", 502)

        # --- Validación del código HTTP ---
        if resp.status_code == 401:
            raise AkuvoxError("Autenticación rechazada por el dispositivo.", 401)
        if resp.status_code == 403:
            raise AkuvoxError(
                "Acceso prohibido (403). Revisa la Allowlist de IPs del dispositivo "
                "o que el modo de autorización esté en Basic.", 403,
            )
        if resp.status_code >= 400:
            raise AkuvoxError(f"El dispositivo devolvió HTTP {resp.status_code}", resp.status_code)

        # --- Parseo y validación del body JSON ---
        try:
            body = resp.json()
        except Exception:
            raise AkuvoxError("Respuesta no-JSON del dispositivo", 502)

        print(f"[Akuvox <<<] target={target} action={action} | HTTP {resp.status_code} | body={body}")

        # Mensajes que algunos modelos de firmware devuelven como informativos,
        # no como errores reales. Se tratan como OK aunque message != "OK".
        # - "Reached the limit": el dispositivo tiene más registros de los que caben
        #   en una sola respuesta (común en doorlog/calllog con mucho volumen).
        # - "No record" / "no record": no hay registros, respuesta vacía válida.
        # - "Not found": idem en algunos modelos.
        INFO_MESSAGES = [
            "Reached the limit",
            "No record",
            "no record",
            "Not found",
        ]

        msg = body.get("message", "")
        if msg != "OK" and not any(info in msg for info in INFO_MESSAGES):
            raise AkuvoxError(
                f"Akuvox error: {msg or 'unknown'}",
                400, body.get("retcode"),
            )

        return body