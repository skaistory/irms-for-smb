from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://localhost/irms"
    keycloak_url: str = "http://localhost:8080"
    keycloak_realm: str = "irms"
    keycloak_client_id: str = "irms-backend"


settings = Settings()
