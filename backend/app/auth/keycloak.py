import time

import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt

from ..settings import settings

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.keycloak_url}/realms/{settings.keycloak_realm}"
    "/protocol/openid-connect/token"
)

# Simple TTL cache so we don't hit Keycloak's realm endpoint on every request.
_key_cache: dict[str, object] = {"value": None, "expires_at": 0.0}
_KEY_TTL = 300  # seconds


async def _fetch_public_key() -> str:
    now = time.time()
    if _key_cache["value"] and now < _key_cache["expires_at"]:
        return _key_cache["value"]  # type: ignore[return-value]

    async with httpx.AsyncClient() as client:
        resp = await client.get(
            f"{settings.keycloak_url}/realms/{settings.keycloak_realm}"
        )
        resp.raise_for_status()

    _key_cache["value"] = resp.json()["public_key"]
    _key_cache["expires_at"] = now + _KEY_TTL
    return _key_cache["value"]  # type: ignore[return-value]


async def get_current_user(token: str = Depends(oauth2_scheme)) -> dict:
    """Validate a Keycloak-issued JWT and return decoded claims.

    The returned dict includes standard OIDC claims.  When Keycloak is
    configured to include group membership in the token, a "groups" key
    will be present — used later by the permission middleware.
    """
    try:
        raw_key = await _fetch_public_key()
        pem = f"-----BEGIN PUBLIC KEY-----\n{raw_key}\n-----END PUBLIC KEY-----"
        return jwt.decode(
            token,
            pem,
            algorithms=["RS256"],
            options={"verify_aud": False},
        )
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        ) from exc
