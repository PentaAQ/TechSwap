# TechSwap – Patrones de diseño en la nube aplicados

Cada patrón está **implementado y probado**. La evidencia está en [`evidencias/resultados-paso3.md`](evidencias/resultados-paso3.md) y [`evidencias/resultados-paso4.md`](evidencias/resultados-paso4.md). Las capturas sugeridas se refieren al dashboard de Grafana "TechSwap – Visión general".

---

## 1. Balanceo de carga con réplicas y conmutación (failover)

- **Problema en TechSwap:** si la única instancia de Django se cae, nadie puede ver el catálogo ni comprar. Con 1 réplica, además, Rails se satura en los picos: 100 % de CPU y p95 de 2,26 s.
- **Dónde está implementado:**
  - `docker-compose.yml`: `django-1/2` y `rails-1/2` con IP fija, límites de CPU y memoria y healthchecks.
  - `infra/nginx/nginx.conf`: upstreams con `max_fails=2 fail_timeout=10s`, `proxy_next_upstream error timeout http_502 http_503 http_504` y `proxy_connect_timeout 1s`.
- **Evidencia:**
  - Paso 3, prueba B frente a A: +44 % de req/s y −89 % de p95.
  - Paso 3, prueba C: django-1 apagado 62 s en plena carga y **0 errores** en 12 221 peticiones.
  - Capturas: "Estado de cada réplica" en DOWN y "Tráfico por réplica", donde django-2 absorbe el tráfico.
- **Costo o desventaja:**
  - El doble de memoria y procesos.
  - Nginx solo reintenta métodos idempotentes: un POST que estaba en curso en la réplica que cae falla, y por eso existe el patrón 5.
  - Con IPs fijas en Nginx, agregar una réplica es manual (editar el compose y `nginx.conf`).
  - Las primeras peticiones a una réplica caída pagan 1 s de `connect_timeout` hasta que se marca como fallida.

## 2. Cache-aside (Redis)

- **Problema en TechSwap:** el catálogo es lo más visitado y cambia poco, pero cada visita consultaba PostgreSQL: 66,5 transacciones/s. La base de datos es el único componente sin réplicas.
- **Dónde está implementado:**
  - `backend/django/core/cache.py`: `product_list_key`, `product_detail_key`, `cache_get`, `cache_set` y `bump_products_version`.
  - `products/views.py`: `product_list` y `product_detail` (GET) leen de la caché y, si no está, consultan la base y guardan el resultado 60 s.
  - **Invalidación por versión** con `bump_products_version()` cuando:
    - se crea, edita o elimina un producto;
    - se publica una reseña;
    - se compra (cambia el stock);
    - se libera o reembolsa una transacción;
    - llega la reputación de Rails (`sync_seller_meta_on_products`).
  - La clave incluye todos los filtros de la URL, ordenados. No incluye al usuario porque la respuesta es igual para todos: se revisó que `ProductSerializer` no tiene campos por usuario.
- **Evidencia:**
  - Prueba a): PostgreSQL bajó de 66,5 a **0,8 transacciones/s (−99 %)**, el hit ratio fue del 99,7 % y el p95 del catálogo pasó de 13 a 6 ms.
  - Capturas: "Caché del catálogo: hit ratio" y "Caché por réplica".
- **Costo o desventaja:**
  - **Datos viejos hasta 60 s** si una escritura no pasa por una función que invalide (por ejemplo, un cambio manual en la base) o si Redis estaba caído en el momento de invalidar.
  - Invalidar por versión descarta **toda** la caché del catálogo con cualquier cambio: es simple, pero tras cada compra hay una ráfaga de *misses*.
  - Cada lectura hace dos idas a Redis (versión + datos).
  - Redis es otra pieza que operar y consume memoria (tope de 200 MB).

## 3. Degradación elegante (fallback a PostgreSQL)

- **Problema en TechSwap:** si Redis falla, una caché ingenua devolvería 500 y tumbaría el catálogo, aunque PostgreSQL esté perfectamente.
- **Dónde está implementado:**
  - `core/cache.py`: todas las operaciones atrapan la excepción, la registran en el log y en la métrica `techswap_product_cache_total{result="error"}`, y siguen sin caché.
  - `settings.CACHES`: `socket_connect_timeout` y `socket_timeout` de 250 ms.
  - Las réplicas de Django **no** dependen de Redis en `depends_on`, así que pueden arrancar sin él.
- **Evidencia:**
  - Prueba b): Redis apagado 90 s, **0 errores**, 3 213 lecturas servidas desde PostgreSQL.
  - Captura: la serie `error` en "Caché por réplica" y la alerta **RedisCaido**.
- **Costo o desventaja:**
  - Durante la caída, toda la carga vuelve a PostgreSQL de golpe (0,6 → 68,6 transacciones/s). Si la base estuviera justa de capacidad, esa caída podría arrastrar a otros servicios.
  - Cada petición paga hasta 250 ms si Redis está "colgado" en lugar de caído.

## 4. Timeout, reintento con backoff exponencial y jitter, y circuit breaker (Django → Rails)

- **Problema en TechSwap:** al liberar un pago o publicar una reseña, Django avisa a Rails para actualizar la reputación del vendedor. Antes usaba un timeout único de 5 s, sin reintentos. Con Rails lento, cada compra esperaba 5 s; con Rails caído, el evento se perdía en silencio.
- **Dónde está implementado** (`backend/django/core/rails_client.py`):
  - **Timeouts separados:** `CONNECT_TIMEOUT = 0.5` s y `READ_TIMEOUT = 1.5` s, con `http.client` de la librería estándar.
  - **Reintentos** (`send_reputation_event`): 3 intentos como máximo, solo ante errores de red, timeouts o respuestas 502/503/504. Espera *full jitter* `random(0, min(1 s, 0,2 s·2ⁿ))` y presupuesto total de 3 s. **Nunca** reintenta un 4xx.
  - **Por qué es seguro reintentar:** cada evento lleva un `eventId` estable (`sale_completed:<tx>`, `refund:<tx>`, `review:<id>`). Rails lo guarda con índice único (`reputation_events`, `users_controller#update_reputation`) e ignora los duplicados.
  - **Circuit breaker** (`CircuitBreaker`):
    - Cerrado → **abierto** tras 3 fallos seguidos.
    - Abierto 15 s: falla al instante, sin llamar a Rails.
    - Luego **semiabierto**: una sola llamada de prueba, protegida con lock. Si funciona, se cierra; si no, se vuelve a abrir.
  - **Métricas:** `techswap_rails_circuit_state`, `techswap_rails_circuit_opens_total` y `techswap_rails_calls_total{result}`.
- **Evidencia:**
  - Prueba c): el breaker se abrió en las 3 instancias y se cerró solo al volver Rails. Hubo 15 reintentos y 7 llamadas cortadas. Las reseñas tardaron como máximo 3,98 s mientras se abría el breaker y después respondieron sin esperar.
  - Reenvío manual de un evento ya aplicado: `duplicate: true`, sin contar dos veces.
  - Capturas: el panel "Circuit breaker Django → Rails" (estado en el tiempo) y la alerta **CircuitBreakerAbierto**.
- **Costo o desventaja:**
  - **Complejidad:** más código y más estados que probar.
  - El estado vive **en cada proceso** (6 breakers en Django más el del worker): cada uno tiene que fallar 3 veces para abrirse, y se ven varias aperturas (13 en la prueba).
  - Un breaker abierto **rechaza llamadas aunque Rails ya haya vuelto**, hasta que pasen los 15 s y haya una nueva llamada.
  - Los reintentos suman latencia (hasta 3 s) antes de que el breaker se abra.
  - Exige que el receptor sea idempotente: hubo que tocar Rails.

## 5. Idempotencia (`Idempotency-Key`)

- **Problema en TechSwap:** si el comprador hace doble clic en "Comprar", o el navegador o la red repiten el POST, se crean dos compras y se descuenta stock dos veces. Ni Nginx ni el cliente pueden reintentar un POST de forma segura.
- **Dónde está implementado:**
  - `transactions/models.py`: campo `idempotency_key` con `UniqueConstraint(buyer_username, idempotency_key)`, migración `0003`.
  - `transactions/views.py` → `transaction_list` (POST) y `_idempotent_replay`:
    - Si la clave ya existe, devuelve **la misma respuesta** (201 + `Idempotent-Replayed: true`) sin tocar el stock.
    - Si dos POST llegan a la vez, el índice único hace fallar al segundo, se revierte su `atomic()` y se devuelve la transacción del primero.
    - La misma clave con otro producto da 422.
  - Frontend:
    - `App.tsx` (`handlePurchase`): una clave por intento de compra, reutilizada ante doble clic o error de red y descartada tras el éxito o un 4xx.
    - `djangoApi.ts`: envía la cabecera.
    - `http.ts`: admite cabeceras extra.
- **Evidencia:**
  - Prueba d): POST repetido y POST simultáneos dieron **1 sola transacción** y el stock se descontó una vez; otro producto con la misma clave dio 422.
  - Captura: la salida de `paso4-d-idempotencia.txt`.
- **Costo o desventaja:**
  - Una columna y un índice más.
  - El cliente debe generar y conservar la clave: sin cabecera no hay protección.
  - La respuesta repetida muestra el **estado actual** de la transacción, no una copia exacta de la primera respuesta. Si mientras tanto se envió el pedido, el estado será distinto.
  - Las claves no expiran.

## 6. Outbox transaccional (consistencia eventual Django → Rails)

- **Problema en TechSwap:** la venta se guarda en la base de Django y la reputación en la de Rails, y no hay una transacción que abarque las dos. Si Rails está caído al confirmar una venta, la venta debe completarse igual, pero el vendedor no debe perder esa venta en su reputación.
- **Dónde está implementado:**
  - `core/models.py`: tabla `core_reputation_outbox`.
  - `core/outbox.py` → `enqueue_reputation_event`: guarda el evento como *pending* **dentro del mismo `transaction.atomic()`** que la venta, el reembolso o la reseña. Se guardan los dos o ninguno.
  - Tras el commit, `deliver` lo envía de inmediato con el cliente del patrón 4.
  - `core/management/commands/retry_reputation_events.py`, ejecutado por el servicio `reputation-worker`: reenvía los pendientes cada 60 s y expone `techswap_reputation_outbox_pending`.
- **Evidencia:**
  - Prueba c): el outbox subió a 15 pendientes con Rails caído y **bajó a 0 solo**, 59 s después de que Rails volviera. Rails aplicó 36 eventos para 36 reseñas.
  - Captura: el panel "Outbox de reputación: eventos pendientes".
- **Costo o desventaja:**
  - **Consistencia eventual:** la reputación puede ir hasta unos 60 s por detrás.
  - Una tabla y un servicio más que operar.
  - El orden de los eventos no está garantizado entre reintentos. No importa porque los eventos son acumulativos, pero sí importaría si dependieran del orden.
  - Un evento que Rails rechaza con 4xx queda en `failed` y hay que revisarlo a mano.

## 7. Bulkhead (aislamiento de recursos)

- **Problema en TechSwap:** el paso 3 mostró que Rails se satura (bcrypt). Sin compartimentos, un servicio saturado podría:
  - quedarse con la CPU o la memoria del host;
  - abrir conexiones hasta agotar las 100 de PostgreSQL, dejando sin base de datos al otro servicio;
  - llenar la memoria de Redis.
- **Dónde está implementado:**
  - **CPU y memoria por contenedor** (`docker-compose.yml`): 1 CPU y 512 MB por réplica, 1 CPU y 1 GB para PostgreSQL, 256 MB para Redis.
  - **Concurrencia acotada por réplica:** 3 workers de gunicorn y 5 hilos de puma.
  - **Pools de conexiones acotados:** Django abre como máximo 1 conexión por worker (`conn_max_age=60`) y Rails tiene `pool = RAILS_MAX_THREADS = 5`.
  - **Límite de conexiones por usuario de PostgreSQL** (`infra/postgres/init/01-create-databases.sh`, también aplicado a la base actual):
    - `techswap_django CONNECTION LIMIT 20`, con un uso real de ~9;
    - `techswap_rails CONNECTION LIMIT 30`, con un uso real de ~11;
    - ambos por debajo de `max_connections = 100`, de modo que quedan ≥ 47 para el superusuario, los exporters y el backup.
  - **Redis:** `maxmemory 200mb` con `allkeys-lru`. La caché nunca supera su compartimento: descarta las claves menos usadas.
  - **Redes separadas:** `privada`, `monitoreo` y `publica`.
- **Evidencia:**
  - Paso 3, prueba A: rails-1 llegó al 100 % de **su** CPU mientras Django seguía al 12 % y respondía en milisegundos. La saturación quedó contenida en Rails.
  - Límites comprobados en PostgreSQL: `rolconnlimit` 20 y 30.
- **Costo o desventaja:**
  - **Capacidad ociosa:** un servicio no puede usar la CPU libre de otro aunque esté disponible.
  - Si un límite queda corto, el servicio falla antes: Django recibiría "too many connections" con su tope de 20 si se escalara a más de 6 réplicas sin ajustarlo.
  - Hay que recalcular los límites al escalar (ver `docs/politica-escalado.md`).

## 8. Backups y plan de recuperación ante desastres (DRP)

- **Problema en TechSwap:** un error humano (`DROP TABLE`), un bug que corrompa datos o la pérdida del disco borrarían todas las ventas y usuarios. Las réplicas no protegen de esto: replican también el error.
- **Dónde está implementado:**
  - Servicio `backup` (`infra/backup/backup.sh`):
    - `pg_dump -Fc` comprimido de las 2 bases **cada hora**;
    - nombre con fecha y hora;
    - **últimos 7** por base;
    - volumen `backups`, separado de los datos.
  - Backup manual: `docker compose exec backup /scripts/backup.sh`.
  - Restauración: `infra/backup/restore.sh`, con `pg_restore --clean` en una sola transacción, limpieza de caché y medición del RTO.
  - Alertas **BackupAntiguo**, **BackupFallido** y **BackupSinMetricas**, alimentadas por el *textfile collector* de node-exporter.
  - Procedimientos por escenario en `docs/drp.md`.
- **Evidencia:**
  - Prueba e): dato creado → backup → `DROP TABLE` → restauración en **13 s**. El dato volvió y lo escrito después del backup se perdió (RPO).
  - Captura: el panel "Antigüedad del último backup" y la salida de `restore.sh`.
- **Costo o desventaja:**
  - **RPO de 1 h:** se pierde lo escrito desde el último backup. Bajarlo implica backups más frecuentes, que cuestan más disco y carga, o PITR/WAL, que es más complejo.
  - La restauración **detiene** el servicio de esa base durante ~13 s.
  - Los backups están **en el mismo disco**: no sirven si se pierde la VM, hasta que se copien a otra región (paso 5).
  - Restaurar una sola base puede dejarla desincronizada de la otra. El `eventId` mitiga los duplicados de reputación.
