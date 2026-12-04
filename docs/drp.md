# TechSwap – Plan de recuperación ante desastres (DRP)

**Alcance:** el stack de `docker-compose.yml`:
- gateway Nginx;
- 2 réplicas de Django y 2 de Rails;
- PostgreSQL con 2 bases: `techswap_products` (Django) y `techswap_community` (Rails);
- Redis como caché;
- el monitoreo.

**Evidencia:** [`evidencias/resultados-paso4.md`](evidencias/resultados-paso4.md) y [`evidencias/paso4-e-backup.txt`](evidencias/paso4-e-backup.txt).

## 1. Objetivos (RTO / RPO)

| | Objetivo | Medido (prueba e del paso 4) |
|---|---|---|
| **RPO** (datos que se pueden perder) | **≤ 1 h** | 1 h por diseño: backup cada hora (`BACKUP_INTERVAL_SECONDS=3600`). En la prueba se perdió solo el dato creado después del último backup |
| **RTO** restaurar una base dañada | **≤ 15 min** | **13 s** con `infra/backup/restore.sh`, desde detener los servicios hasta tenerlos healthy. 14 s desde el desastre hasta el catálogo en 200 |
| **RTO** caída de una réplica | 0 (sin corte) | 0 errores en 12 221 peticiones (paso 3, prueba C) |
| **RTO** caída de Redis | 0 (sin corte, servicio degradado) | **0 errores** con Redis caído 90 s; al volver, la caché se llenó sola |
| **RTO** caída de Rails completo | Catálogo: 0. Login, foro y perfiles: lo que tarde en volver Rails | Catálogo **365/365 respuestas 200** con Rails caído 101 s. Reputación al día **59 s** después de volver Rails (outbox en 0) |
| **RTO** pérdida de la VM | ≤ 1 h (manual) | No medido: requiere la VM del paso 5. Estimado en la sección 3.5 |

Cómo están implementados los backups:
- **Servicio `backup`:** ejecuta `pg_dump -Fc` (comprimido) de las dos bases cada hora. Cada archivo lleva fecha y hora en el nombre (`<base>_AAAAMMDD_HHMMSS.dump`).
- **Retención:** se conservan los **7 más recientes** por base, en el volumen `backups`, separado de `postgres-data`.
- **Backup manual:** `docker compose exec backup /scripts/backup.sh`.
- **Restauración:** `infra/backup/restore.sh <django|rails> [latest|archivo|list]`.
- **Vigilancia:** las alertas **BackupAntiguo** (más de 2 h 10 min sin un backup correcto), **BackupFallido** y **BackupSinMetricas**, y el panel "Antigüedad del último backup".

## 2. Detección: qué mirar

| Señal | Dónde |
|---|---|
| Réplica caída | Panel **Estado de cada réplica** (DOWN en ~5 s) · alerta **ReplicaCaida** (30 s) |
| Redis caído | Panel **Caché por réplica**: aparece `error` · panel **Hit ratio** sin datos · alerta **RedisCaido** |
| Rails caído | Panel **Circuit breaker**: pasa a Abierto · panel **Outbox pendientes** sube · alertas **CircuitBreakerAbierto** y **ReplicaCaida** (rails-1 y rails-2) |
| Base dañada | 5xx en el panel **Errores** · alerta **TasaErrores5xxAlta** · panel **Conexiones de PostgreSQL** |
| Backups fallando | Panel **Antigüedad del último backup** · alertas **BackupAntiguo** y **BackupFallido** |
| VM o región caída | Prometheus y Grafana viven en la misma VM: **no se pueden alertar a sí mismos**. En la nube hace falta un chequeo externo (sección 4) |

## 3. Escenarios

### 3.1 Cae una réplica (django-1, rails-2…)
- **Impacto:** ninguno para el usuario. Nginx deja de enviarle tráfico (`max_fails`) y reintenta las peticiones idempotentes en la otra réplica (`proxy_next_upstream`). La capacidad se reduce a la mitad.
- **Detección:** panel de estado en DOWN y alerta **ReplicaCaida**.
- **Recuperación:**
  1. Automática: `restart: unless-stopped` la reinicia si el proceso muere.
  2. Si fue un `stop` o el contenedor no vuelve: `docker compose start django-1` y revisar `docker compose logs django-1`.
  3. Nginx la reincorpora sola en ≤ 10 s (`fail_timeout`).
- **Evidencia:** paso 3, prueba C (django-1 apagado 62 s, 0 errores).

### 3.2 Cae Redis
- **Impacto:** el catálogo sigue funcionando. Cada lectura va a PostgreSQL (cache-aside con degradación elegante: `core/cache.py`), con más latencia y más carga en la base. No se pierde ningún dato: Redis solo guarda la caché.
- **Detección:** alerta **RedisCaido**; en el panel de caché, la serie `error` sube.
- **Recuperación:**
  1. `docker compose start redis`, aunque `restart` normalmente ya lo reinicia.
  2. La caché se vuelve a llenar sola (TTL de 60 s).
  3. Si Redis vuelve con datos viejos (tiene AOF), quedan obsoletos como máximo 60 s. Para forzar la limpieza: `docker compose exec redis sh -c 'redis-cli -a "$REDIS_PASSWORD" FLUSHDB'`.

### 3.3 Cae Rails completo (rails-1 y rails-2)
- **Impacto:**
  - El **catálogo, el detalle y las transacciones siguen funcionando**, porque Django valida el JWT localmente.
  - No funcionan el login, el registro, el foro ni los perfiles.
  - Las ventas, reembolsos y reseñas se completan igual. Su evento de reputación queda **pendiente en el outbox**, y el circuit breaker evita que Django espere a Rails en cada petición.
- **Detección:** alertas **CircuitBreakerAbierto** y **ReplicaCaida**; los paneles del breaker y del outbox.
- **Recuperación:**
  1. `docker compose start rails-1 rails-2` y revisar el log.
  2. Al volver Rails, el breaker pasa a semiabierto con la siguiente llamada y se cierra.
  3. `reputation-worker` reenvía los pendientes en ≤ 60 s. Es seguro porque Rails ignora los `eventId` repetidos.
  4. Comprobar que el panel del outbox vuelve a 0.
  5. Si un evento queda en `failed` (Rails lo rechazó con 4xx): revisarlo en la tabla `core_reputation_outbox`.

### 3.4 Se corrompe o se borra una base de datos
- **Impacto:** el servicio de esa base responde 500. En la prueba e) se borraron las tablas del catálogo.
- **Detección:** 5xx en el panel de errores, alerta **TasaErrores5xxAlta** y quejas de usuarios.
- **Recuperación:**
  1. Ver los backups disponibles: `infra/backup/restore.sh django list`.
  2. Elegir el último backup **anterior** al daño. Si el daño ya entró en el último backup, usar uno más viejo.
  3. Restaurar: `infra/backup/restore.sh django latest`, o con el archivo elegido. El script:
     - detiene los servicios que escriben en esa base;
     - ejecuta `pg_restore --clean` en una sola transacción (si falla, la base queda como estaba);
     - vacía la caché;
     - vuelve a encender los servicios y mide el tiempo.
  4. Se pierde lo escrito después del backup: como máximo 1 h (el RPO).
  5. Si se restaura una base sin la otra, pueden quedar diferencias entre ellas. Por ejemplo, una venta restaurada en Django cuyo evento ya está en Rails: al reenviarse, Rails lo ignora gracias al `eventId`.
- **Evidencia:** prueba e del paso 4 (RTO de 13 s).

### 3.5 Se pierde la VM completa
- **Impacto:** caída total. En la VM están todos los contenedores, **los volúmenes de datos y los backups** (el volumen `backups` está en el mismo disco).
- **Detección:** solo desde fuera, porque el monitoreo también se cae: chequeo externo de disponibilidad en la nube (sección 4).
- **Recuperación** (manual, RTO estimado ≤ 1 h):
  1. Crear una VM nueva, instalar Docker y clonar el repo.
  2. Recrear el `.env` con los secretos, guardados fuera de la VM (gestor de secretos).
  3. Ejecutar `docker compose up -d --build`: las bases se crean vacías y con seed.
  4. Restaurar los backups desde la copia externa, si existe (sección 4): `restore.sh django <archivo>` y `restore.sh rails <archivo>`.
  5. Apuntar el DNS o la IP pública a la nueva VM.
- **Limitación actual:** hoy, **sin copia externa de los backups, perder la VM significa perder los datos**. Es la principal mejora para el paso 5.

### 3.6 Se cae la región de la nube
- **Impacto:** igual que perder la VM, y además no se puede crear la VM nueva en la misma región.
- **Recuperación:** igual que en 3.5, pero en **otra región**, con los backups copiados en almacenamiento de objetos de esa otra región. El RPO pasa a ser el tiempo desde la última copia externa.

## 4. Qué cambiaría en la nube (paso 5)

| Cambio | Para qué | Costo o desventaja |
|---|---|---|
| Copiar cada backup a **almacenamiento de objetos en otra región**: un `gsutil`/`aws s3 cp` al final de `backup.sh`, o una regla de replicación del bucket | Sobrevivir a la pérdida de la VM o la región (escenarios 3.5 y 3.6) | Costo de almacenamiento y egreso. Hay que proteger las credenciales del bucket |
| Ciclo de vida del bucket: 7 diarios + 4 semanales | Retención más larga que 7 horas sin llenar el disco | Más copias, más costo |
| **Snapshots del disco** de la VM (diarios) | Recuperar la VM completa más rápido que reinstalando | Son crash-consistent; el `pg_dump` sigue siendo la fuente fiable |
| **Base de datos administrada** (Cloud SQL o RDS) con PITR y réplica en otra zona | RPO de minutos (point-in-time recovery) y conmutación automática | Mayor costo mensual y menos control |
| Secretos en un **gestor de secretos** | Poder recrear el `.env` si se pierde la VM | Otro servicio que administrar |
| **Chequeo externo** de disponibilidad (uptime check) y alertas por correo | Detectar la caída de la VM, que el Prometheus interno no puede ver | Bajo costo; hay que configurar quién recibe la alerta |
| Restauración de prueba mensual (`pruebas-resiliencia.sh backup`) | Un backup que nunca se restauró no es un backup | Unos minutos de trabajo al mes |

## 5. Pruebas periódicas del DRP

| Qué | Cómo | Frecuencia |
|---|---|---|
| Restauración real | `infra/loadtest/pruebas-resiliencia.sh backup` | Mensual y tras cambiar el esquema |
| Caída de réplica, Redis y Rails | `pruebas-elasticidad.sh c` y `pruebas-resiliencia.sh redis` / `rails` | Antes de cada entrega o despliegue |
| Alertas de backup | Detener `backup` más de 2 h en un entorno de prueba y ver **BackupAntiguo** | Trimestral |
