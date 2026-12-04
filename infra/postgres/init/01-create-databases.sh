#!/bin/bash
# Crea una base de datos y un usuario propio para cada backend.
# PostgreSQL ejecuta este script UNA sola vez: cuando el volumen de datos está vacío.
set -euo pipefail

psql -v ON_ERROR_STOP=1 \
     --username "$POSTGRES_USER" \
     --dbname "$POSTGRES_DB" \
     -v django_db="$DJANGO_DB_NAME" -v django_user="$DJANGO_DB_USER" -v django_pass="$DJANGO_DB_PASSWORD" \
     -v rails_db="$RAILS_DB_NAME"   -v rails_user="$RAILS_DB_USER"   -v rails_pass="$RAILS_DB_PASSWORD" <<-'EOSQL'
	CREATE ROLE :"django_user" LOGIN PASSWORD :'django_pass';
	CREATE DATABASE :"django_db" OWNER :"django_user";
	REVOKE ALL ON DATABASE :"django_db" FROM PUBLIC;

	CREATE ROLE :"rails_user" LOGIN PASSWORD :'rails_pass';
	CREATE DATABASE :"rails_db" OWNER :"rails_user";
	REVOKE ALL ON DATABASE :"rails_db" FROM PUBLIC;

	-- Bulkhead: cada servicio tiene un tope propio de conexiones, por debajo de
	-- max_connections (100). Si un servicio se satura y abre conexiones de más,
	-- choca con SU límite y no deja sin conexiones al otro.
	--   Django: 2 réplicas × 3 workers + migrate + reputation-worker ≈ 9 → tope 20
	--   Rails:  2 réplicas × pool 5 + migrate ≈ 11 → tope 30
	--   Quedan ≥ 47 para el superusuario (exporter, backup, administración).
	ALTER ROLE :"django_user" CONNECTION LIMIT 20;
	ALTER ROLE :"rails_user" CONNECTION LIMIT 30;
EOSQL

echo "Bases creadas: $DJANGO_DB_NAME (usuario $DJANGO_DB_USER), $RAILS_DB_NAME (usuario $RAILS_DB_USER)"
