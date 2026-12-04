# TechSwap con Docker

Stack completo en contenedores: gateway Nginx, frontend, 2 réplicas de Django, 2 de Rails, PostgreSQL 16 y Redis 7. A eso se suma el monitoreo: Prometheus, Grafana, cAdvisor, node-exporter y exporters de Nginx, PostgreSQL y Redis.

## Requisitos

- Docker Engine 24+ con Docker Compose v2 (Docker Desktop, Colima u OrbStack).
- Puerto 80 libre en el host (o cambia `HTTP_PORT` en `.env`).
- Recursos recomendados: 4 CPU y 6 GB de RAM para el runtime de Docker.

En Mac con Colima:
```bash
brew install colima docker docker-compose
colima start --cpu 4 --memory 6
```

## Levantar el proyecto

```bash
cp .env.example .env        # y reemplaza cada "change-me" con: openssl rand -hex 32
docker compose up -d --build
docker compose ps           # todo "healthy" (los *-migrate quedan "Exited (0)")
```

| Qué | URL | Acceso |
|---|---|---|
| Tienda | http://localhost | `buyer@techswap.dev` / `demo1234` |
| Grafana | http://localhost/grafana/ | `GRAFANA_ADMIN_USER` / `GRAFANA_ADMIN_PASSWORD` del `.env` |
| Prometheus | http://127.0.0.1:9090 | Solo desde el propio equipo, sin login |

Al arrancar pasa esto, en orden:
1. `postgres` crea las dos bases. Solo ocurre la primera vez, con el script `infra/postgres/init/`.
2. `django-migrate` y `rails-migrate` corren las migraciones una sola vez. Los seeds solo se ejecutan si la base está vacía, porque borran datos.
3. Arrancan las réplicas. Nginx empieza a recibir tráfico cuando todas están healthy.

Para detener: `docker compose down`. Esto conserva los datos.
Para borrar también los datos: `docker compose down -v`.

## Monitoreo

**Grafana:** abre http://localhost/grafana/ e inicia sesión. El dashboard **TechSwap – Visión general** es la página de inicio (también está en Dashboards → TechSwap). Se refresca cada 5 s y tiene:

| Fila | Paneles |
|---|---|
| Estado (en vivo) | Estado UP/DOWN de cada réplica · Alertas activas |
| Latencia | p50 / p95 / p99 por réplica de Django y de Rails (línea roja en 800 ms) |
| Tráfico y errores | req/s por réplica + total de Nginx · errores 4xx / 5xx por réplica |
| Saturación | CPU y memoria de django-1/2, rails-1/2, postgres y redis (en % del límite y en valor absoluto) |
| Gateway y datos | Conexiones de Nginx · conexiones de PostgreSQL por base · memoria de Redis · CPU y memoria del host |

El dashboard y el datasource se aprovisionan desde `infra/grafana/` (están en el repo). Los cambios hechos en la interfaz no se guardan: hay que editar el JSON.

**Prometheus:** en http://127.0.0.1:9090:
- **Status → Target health:** muestra los 11 targets, que deben estar UP.
- **Alerts:** muestra las reglas de `infra/prometheus/alerts.yml`.

La retención es de 7 días o 2 GB. En una VM, Prometheus se abre con un túnel: `ssh -L 9090:127.0.0.1:9090 usuario@vm`.

Alertas configuradas (sin Alertmanager: se ven en Prometheus y en el panel "Alertas activas"):

| Alerta | Condición |
|---|---|
| ReplicaCaida | `up == 0` de una réplica de Django o Rails durante más de 30 s |
| CPUAltaContenedor | CPU > 80 % de su límite durante 2 min |
| MemoriaAltaContenedor | Memoria > 85 % de su límite durante 1 min |
| TasaErrores5xxAlta | > 5 % de respuestas 5xx en una réplica durante 1 min |
| ExporterCaido | Un exporter (o `reputation-worker`) sin responder durante 1 min |
| CircuitBreakerAbierto | El breaker de Django hacia Rails abierto durante 30 s |
| OutboxReputacionAtascado | Eventos de reputación pendientes durante más de 10 min |
| RedisCaido | `redis_up == 0` durante 30 s (el catálogo se sirve sin caché) |
| BackupAntiguo / BackupFallido / BackupSinMetricas | Último backup con más de 2 h 10 min / último intento fallido / sin métricas de backup |

## Prueba de carga (k6)

k6 corre en su imagen oficial: no hay que instalar nada. Entra por la red `publica` contra el gateway, como un cliente externo.

```bash
# Una ejecución (4 min: calentamiento → carga normal → pico → bajada)
docker compose --profile loadtest run --rm k6 run /scripts/techswap.js

# Más o menos carga sin editar el script (multiplica los usuarios virtuales)
docker compose --profile loadtest run --rm -e SCALE=0.5 k6 run /scripts/techswap.js

# Pruebas de elasticidad con evidencia en docs/evidencias/
infra/loadtest/pruebas-elasticidad.sh a      # 1 réplica de cada backend
infra/loadtest/pruebas-elasticidad.sh b      # 2 réplicas
infra/loadtest/pruebas-elasticidad.sh c      # 2 réplicas, se apaga django-1 a mitad
infra/loadtest/pruebas-elasticidad.sh todas  # las tres (~16 min)
```

Escenario de cada usuario virtual: lista productos → abre un producto → lista hilos del foro → en el 20 % de las iteraciones hace login. Entre pasos hay pausas de 0,3 a 1 s. Umbrales: p95 < 800 ms y errores < 1 %.

Resultados y conclusiones: [`docs/evidencias/resultados-paso3.md`](docs/evidencias/resultados-paso3.md).
Política de escalado: [`docs/politica-escalado.md`](docs/politica-escalado.md).

## Demo: apagar una réplica mientras se mira el dashboard

1. Abre Grafana en el dashboard y deja el refresco en 5 s.
2. En otra terminal, genera carga:
   ```bash
   docker compose --profile loadtest run --rm k6 run /scripts/techswap.js
   ```
3. Cuando el panel de tráfico muestre carga, apaga una réplica:
   ```bash
   docker compose stop django-1
   ```
4. Esto es lo que se ve:
   - "Estado de cada réplica" pasa django-1 a **DOWN** (rojo) en unos 5-10 s.
   - En "Tráfico", la línea de django-1 cae a 0 y django-2 absorbe todo.
   - "Errores" sigue en 0, porque Nginx reintenta en la otra réplica.
   - A los ~30 s aparece **ReplicaCaida** en "Alertas activas" (y en Prometheus → Alerts).
5. Enciéndela de nuevo con `docker compose start django-1`: vuelve a UP, recupera su parte del tráfico y la alerta se resuelve.

Sin k6 también funciona, con un bucle de `curl`:
`for i in $(seq 100); do curl -s -o /dev/null -w "%{http_code} " http://localhost/api/products/; done`

## Resiliencia (paso 4)

| Patrón | Dónde | Cómo verlo |
|---|---|---|
| Cache-aside (Redis) | `core/cache.py`, `products/views.py` | Panel "Caché del catálogo" (hit ratio y hit/miss/error por réplica) |
| Timeout + reintento con backoff y jitter + circuit breaker | `core/rails_client.py` | Panel "Circuit breaker Django → Rails" y "Llamadas a Rails" |
| Outbox transaccional | `core/outbox.py`, servicio `reputation-worker` | Panel "Outbox de reputación: eventos pendientes" |
| Idempotencia (`Idempotency-Key`) | `transactions/views.py`, frontend `App.tsx` | Prueba d) |
| Bulkhead | Límites de CPU y memoria, límite de conexiones por usuario de PostgreSQL, `maxmemory` de Redis | `docs/patrones.md` |
| Backups y DRP | Servicio `backup`, `infra/backup/` | Panel "Antigüedad del último backup", `docs/drp.md` |

Detalle, evidencia y costo de cada patrón: [`docs/patrones.md`](docs/patrones.md). Plan de recuperación: [`docs/drp.md`](docs/drp.md).

### Pruebas de resiliencia

Requieren Docker, `curl` y `jq` (en Linux: `apt install jq`). La evidencia queda en `docs/evidencias/paso4-*`.

```bash
infra/loadtest/pruebas-resiliencia.sh cache         # a) carga con caché vs. paso 3       (~6 min)
infra/loadtest/pruebas-resiliencia.sh redis         # b) Redis cae durante la carga         (~5 min)
infra/loadtest/pruebas-resiliencia.sh rails         # c) caen rails-1 y rails-2            (~4 min)
infra/loadtest/pruebas-resiliencia.sh idempotencia  # d) POST repetido / simultáneo          (~5 s)
infra/loadtest/pruebas-resiliencia.sh backup        # e) backup → desastre → restauración   (~30 s)
```

Resultados: [`docs/evidencias/resultados-paso4.md`](docs/evidencias/resultados-paso4.md).

### Backups y restauración

```bash
docker compose exec backup /scripts/backup.sh      # backup manual (además del automático cada hora)
docker compose exec backup ls -lh /backups/techswap_products /backups/techswap_community
infra/backup/restore.sh django list                # backups disponibles de Django
infra/backup/restore.sh django latest              # restaura el último (también: rails, o un archivo concreto)
```

`restore.sh` hace cuatro cosas:
1. Detiene los servicios que escriben en la base.
2. Ejecuta `pg_restore --clean` en una sola transacción.
3. Vacía la caché, si la base es la de Django.
4. Enciende los servicios de nuevo e imprime el tiempo total, que es el RTO.

## Servicios, puertos y redes

| Servicio | Imagen | Puerto interno | Puerto en el host | Redes | IP fija | Límite CPU / RAM |
|---|---|---|---|---|---|---|
| nginx (gateway) | nginx:1.28-alpine | 80, 8080 (stub_status) | **80** | publica, privada, monitoreo | — | 0,5 / 128 MB |
| frontend | techswap-frontend | 80 | — | privada | 172.28.0.30 | 0,25 / 64 MB |
| django-1 / django-2 | techswap-django | 8000 | — | privada, monitoreo | .11 / .12 | 1 / 512 MB c/u |
| rails-1 / rails-2 | techswap-rails | 3001 | — | privada, monitoreo | .21 / .22 | 1 / 512 MB c/u |
| django-migrate / rails-migrate | (las mismas) | — | — | privada | — | — |
| reputation-worker | techswap-django | 9200 (métricas) | — | privada, monitoreo | — | 0,25 / 128 MB |
| postgres | postgres:16-alpine | 5432 | — | privada | — | 1 / 1 GB |
| redis | redis:7-alpine (`maxmemory 200mb`) | 6379 | — | privada | — | 0,25 / 256 MB |
| backup | postgres:16-alpine | — | — | privada | — | 0,5 / 256 MB |
| prometheus | prom/prometheus:v3.5.0 | 9090 | **127.0.0.1:9090** | monitoreo, admin | — | 0,5 / 512 MB |
| grafana | grafana/grafana:12.1.0 | 3000 (vía Nginx en /grafana/) | — | monitoreo | 172.29.0.10 | 0,5 / 256 MB |
| cadvisor | ghcr.io/google/cadvisor:v0.61.1 | 8080 | — | monitoreo | — | 0,5 / 256 MB |
| node-exporter | prom/node-exporter:v1.9.1 | 9100 | — | monitoreo | — | 0,25 / 64 MB |
| nginx-exporter | techswap-nginx-exporter | 9113 | — | monitoreo | — | 0,25 / 64 MB |
| postgres-exporter | prometheuscommunity/postgres-exporter | 9187 | — | privada, monitoreo | — | 0,25 / 64 MB |
| redis-exporter | oliver006/redis_exporter | 9121 | — | privada, monitoreo | — | 0,25 / 64 MB |
| k6 (solo `--profile loadtest`) | grafana/k6:1.1.0 | — | — | publica | — | — |

Rutas del gateway:
- `/api/v1/` → Rails
- `/api/` y `/media/` → Django
- `/grafana/` → Grafana
- `/` → frontend

El `/metrics` de Django y Rails no se enruta: solo Prometheus lo lee, por la red `monitoreo`.

Redes:
- **publica:** única red de la app con salida al host. Solo están Nginx y, durante las pruebas, k6.
- **privada:** red `internal: true`, sin salida a internet ni acceso desde el host. Están la app, PostgreSQL y Redis.
- **monitoreo:** red `internal: true` para Prometheus, Grafana y los exporters. Las réplicas y Nginx también están aquí para que los raspen. `stub_status` (Nginx :8080) solo acepta esta subred (172.29.0.0/24); desde cualquier otro origen da 403, y el puerto 8080 no se publica.
- **admin:** solo sirve para publicar Prometheus en `127.0.0.1:9090`.

### Límites de recursos (por qué estos valores)

- **Réplicas de Django y Rails: 1 CPU y 512 MB cada una.**
  - Con 4 CPU en total, un núcleo por réplica hace que cada réplica tenga una capacidad fija y medible. Así se nota la diferencia entre 1 y 2 réplicas en la prueba de elasticidad.
  - La memoria alcanza para los 3 workers de gunicorn (unos 60-80 MB cada uno) y para puma con 5 hilos, que usa unos 150-200 MB.
- **PostgreSQL: 1 CPU y 1 GB.** Lo comparten las 4 réplicas, así que no debe ser el primer cuello de botella.
- **Servicios auxiliares (Nginx, Redis, exporters y monitoreo): entre 0,25 y 0,5 CPU.** Los límites son ajustados para que no le quiten CPU a la aplicación.
- **Memoria total de los límites: unos 4,7 GB.** Cabe en los 6 GB de la VM. Los límites de CPU suman más de 4 a propósito: son topes, no reservas.

## Archivos

| Archivo | Para qué sirve |
|---|---|
| `docker-compose.yml` | Define todos los servicios, healthchecks, redes, límites y volúmenes. |
| `.env.example` | Lista de variables con su explicación. El `.env` real no se sube a git. |
| `infra/nginx/nginx.conf` | Gateway: rutas, upstreams con 2 réplicas, conmutación, `/grafana/` y `stub_status` interno. |
| `infra/postgres/init/01-create-databases.sh` | Crea una base y un usuario para Django y otros para Rails. |
| `infra/prometheus/prometheus.yml` | Targets que raspa Prometheus y etiquetas por réplica o servicio. |
| `infra/prometheus/alerts.yml` | Reglas de alerta. |
| `infra/grafana/provisioning/` | Datasource de Prometheus y proveedor de dashboards. |
| `infra/grafana/dashboards/techswap-overview.json` | Dashboard "TechSwap – Visión general". |
| `infra/nginx-exporter/Dockerfile` | nginx-prometheus-exporter sobre busybox, para poder tener healthcheck. |
| `infra/loadtest/techswap.js` | Escenario de carga de k6. |
| `infra/loadtest/pruebas-elasticidad.sh` | Ejecuta las pruebas A/B/C y guarda la evidencia. |
| `infra/loadtest/pruebas-resiliencia.sh` | Pruebas de resiliencia a) a e) del paso 4. |
| `infra/backup/backup.sh` | Backup con `pg_dump` (servicio `backup`, o manual) y métricas para Prometheus. |
| `infra/backup/restore.sh` | Restaura una base desde un backup y mide el RTO. |
| `backend/django/Dockerfile` | Python 3.13 slim, `collectstatic`, gunicorn con usuario `app`. |
| `backend/rails/Dockerfile` | Ruby 3.3 slim multi-stage, sin gems de dev/test, puma con usuario `rails`. |
| `frontend/Dockerfile` + `frontend/nginx.conf` | Build con Node 22 y pnpm, servido por Nginx como SPA. |
