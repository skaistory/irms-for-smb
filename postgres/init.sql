-- Runs once on first container start (pgdata volume empty).
-- The default database "irms" is created by POSTGRES_DB.
-- Keycloak needs its own database.
CREATE DATABASE keycloak;
