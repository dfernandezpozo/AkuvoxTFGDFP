"""
@module routers.auth
@description Endpoints de autenticación y salud del servicio.
             /api/auth/login es el único endpoint público (no requiere token).
"""
from fastapi import APIRouter, HTTPException

from app.core import (
    LoginRequest, Token,
    authenticate, create_token, TOKEN_EXPIRE_HOURS,
)
from .deps import Auth

router = APIRouter(prefix="/api", tags=["auth"])


@router.post("/auth/login", response_model=Token)
def login(payload: LoginRequest):
    """
    @endpoint POST /api/auth/login
    @description Autentica al usuario y devuelve un JWT.
                 Es el único endpoint público (no requiere token previo).

    @body {LoginRequest} username, password

    @returns {Token} access_token, token_type, expires_in

    @throws {HTTPException} 401 si las credenciales son incorrectas
    """
    if not authenticate(payload.username, payload.password):
        raise HTTPException(401, "Credenciales incorrectas")
    token = create_token(payload.username)
    return Token(access_token=token, token_type="bearer", expires_in=TOKEN_EXPIRE_HOURS * 3600)


@router.get("/auth/me")
def me(user: str = Auth):
    return {"username": user}


@router.get("/health")
async def health():
    return {"status": "ok", "version": "2.0.0"}
