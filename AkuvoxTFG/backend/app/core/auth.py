"""
@module auth
@description Autenticación JWT para el panel de control Akubox.
             Implementa un sistema de usuario único (admin) configurado via .env.
             Usa hashlib nativo en lugar de passlib para compatibilidad con Python 3.14+.

@flow
    1. Cliente POST /api/auth/login  →  authenticate() verifica usuario y contraseña
    2. Si válido, create_token()     →  genera JWT firmado con SECRET_KEY (HS256)
    3. Cliente incluye en cabecera   →  Authorization: Bearer <token>
    4. FastAPI valida con            →  get_current_user() en cada ruta protegida
"""
import os
import secrets
import hashlib
import hmac
from datetime import datetime, timedelta

from jose import JWTError, jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

# ── Configuración desde variables de entorno ───────────────────
SECRET_KEY         = os.getenv("SECRET_KEY", secrets.token_hex(32))
ALGORITHM          = "HS256"
TOKEN_EXPIRE_HOURS = int(os.getenv("TOKEN_EXPIRE_HOURS", "8"))
ADMIN_USERNAME     = os.getenv("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD     = os.getenv("ADMIN_PASSWORD", "admin1234")

bearer = HTTPBearer()


# ── Modelos Pydantic ───────────────────────────────────────────

class LoginRequest(BaseModel):
    """
    @class LoginRequest
    @description Payload del endpoint POST /api/auth/login.

    @param {str} username  Nombre de usuario
    @param {str} password  Contraseña en texto plano (viaja por HTTPS en producción)
    """
    username: str
    password: str


class Token(BaseModel):
    """
    @class Token
    @description Respuesta del endpoint de login con el JWT generado.

    @param {str} access_token  Token JWT firmado
    @param {str} token_type    Siempre "bearer"
    @param {int} expires_in    Segundos hasta expiración
    """
    access_token: str
    token_type: str = "bearer"
    expires_in: int


# ── Funciones de autenticación ─────────────────────────────────

def _hash_password(password: str) -> str:
    """
    @function _hash_password
    @description Genera un hash SHA-256 de la contraseña usando SECRET_KEY como salt.
                 Uso interno — no exponer en API.

    @param {str} password Contraseña en texto plano

    @returns {str} Hash hexadecimal SHA-256
    """
    salt = SECRET_KEY[:32].encode()
    return hashlib.sha256(salt + password.encode()).hexdigest()


def authenticate(username: str, password: str) -> bool:
    """
    @function authenticate
    @description Verifica que el usuario y contraseña coincidan con los configurados en .env.
                 Usa hmac.compare_digest para evitar ataques de timing.

    @param {str} username  Usuario introducido
    @param {str} password  Contraseña introducida

    @returns {bool} True si las credenciales son válidas
    """
    if username != ADMIN_USERNAME:
        return False
    return hmac.compare_digest(
        _hash_password(password),
        _hash_password(ADMIN_PASSWORD),
    )


def create_token(username: str) -> str:
    """
    @function create_token
    @description Genera un JWT firmado con HS256 que expira según TOKEN_EXPIRE_HOURS.
                 El payload incluye el campo estándar "sub" (subject) y "exp" (expiration).

    @param {str} username  Nombre de usuario a incluir en el payload

    @returns {str} Token JWT como string

    @example
        token = create_token("admin")
        # → "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    """
    expire = datetime.utcnow() + timedelta(hours=TOKEN_EXPIRE_HOURS)
    return jwt.encode(
        {"sub": username, "exp": expire},
        SECRET_KEY, algorithm=ALGORITHM,
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
) -> str:
    """
    @function get_current_user
    @description Dependencia de FastAPI que valida el JWT en el header Authorization.
                 Se usa como Depends() en todas las rutas protegidas del panel.

    @param {HTTPAuthorizationCredentials} credentials  Extraído automáticamente del header

    @returns {str} Username del usuario autenticado

    @throws {HTTPException} 401 si el token no es válido, ha expirado o falta el campo "sub"

    @example
        # En una ruta de FastAPI:
        @app.get("/api/devices")
        def devices_list(user: str = Depends(get_current_user)):
            ...
    """
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if not username:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token inválido")
        return username
    except JWTError:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Token inválido o expirado",
            headers={"WWW-Authenticate": "Bearer"},
        )