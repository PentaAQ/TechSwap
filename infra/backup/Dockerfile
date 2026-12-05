# Imagen del servicio backup en producción (docker-compose.prod.yml):
# la misma postgres:16-alpine (pg_dump/pg_restore de la misma versión que la base)
# más curl, para subir cada backup a Azure Blob Storage y descargarlo al restaurar.
FROM postgres:16-alpine
RUN apk add --no-cache curl
