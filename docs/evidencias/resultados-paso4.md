# Paso 4 – Pruebas de resiliencia

**Fecha:** 2026-12-02 (UTC).
**Entorno:** el mismo del paso 3 (Colima, VM de 4 CPU y 6 GB; 1 CPU y 512 MB por réplica).
**Para repetirlas:** `infra/loadtest/pruebas-resiliencia.sh <cache|redis|rails|idempotencia|backup>`.

## Resumen

| Prueba | Qué se hizo | Resultado clave | ¿Cumple? |
|---|---|---|---|
| **a) Caché** | Carga de la prueba B del paso 3 (2 réplicas, 60 VUs en el pico), ahora con cache-aside | Consultas a PostgreSQL de Django: **−99 %** (66,5 → 0,8 transacciones/s). Hit ratio **99,7 %**. p95 de productos: 13 → 6 ms | ✓ |
| **b) Redis caído** | Redis apagado 90 s en mitad de la carga | **0 errores** (0 % en k6, 0 respuestas 5xx). 3 213 lecturas servidas desde PostgreSQL. p95 global de 269 ms (< 800) | ✓ |
| **c) Rails caído** | rails-1 y rails-2 apagados 101 s, con tráfico de catálogo y reseñas | Catálogo con **365/365 respuestas 200** y reseñas con **36/36 respuestas 201**. Breaker abierto y luego **cerrado solo**. Outbox hasta 15 pendientes → **0** a los 59 s de volver Rails. **36 eventos aplicados = 36 reseñas** | ✓ |
| **d) Idempotencia** | El mismo POST de compra dos veces, en secuencia y en paralelo | **1 sola transacción** por clave, stock descontado **una vez**, la repetición devuelve `Idempotent-Replayed: true`, otra compra con la misma clave da 422 | ✓ |
| **e) Backup y restauración** | Dato de prueba → backup → `DROP TABLE` del catálogo → `restore.sh` | **RTO 13 s** (14 s desde el desastre). El dato anterior al backup volvió; el posterior se perdió, dentro del RPO de 1 h | ✓ |

## a) Cache-aside: misma carga con y sin caché

| Métrica | Sin caché (paso 3, prueba B) | Con caché (paso 4) | Cambio |
|---|---|---|---|
| Peticiones / throughput | 12 298 / 50,9 req/s | 12 390 / 51,1 req/s | = |
| Latencia p50 | 3,8 ms | 2,4 ms | −37 % |
| Latencia p95 global / p99 | 246 / 703 ms | 246 / 687 ms | = |
| p95 listar productos | 13 ms | **6 ms** | −54 % |
| p95 detalle de producto | 10 ms | **6 ms** | −40 % |
| Errores | 0 % | 0 % | = |
| **Transacciones/s en PostgreSQL** (base de Django) | **66,5** | **0,8** | **−99 %** |
| Filas leídas/s en PostgreSQL | 594 | 99 | −83 % |
| CPU media de PostgreSQL | 2,4 % | 1,2 % | −50 % |
| CPU media por réplica de Django | 6,6 % | 4,3 % | −35 % |
| Hit ratio de Redis | — | **99,7 %** (7 825 hits y 53 misses en Django) | |

**Conclusión.** La caché casi elimina la carga del catálogo sobre PostgreSQL: solo llega a la base 1 de cada 150 lecturas, aproximadamente un *miss* cada 60 s por clave (el TTL). También reduce a la mitad la latencia del catálogo.

El throughput y el p95 global no cambian, por dos motivos:
- En la prueba cada usuario espera su respuesta antes de seguir y hace pausas entre pasos (carga en bucle cerrado), así que el ritmo de peticiones lo marcan esas pausas, no la velocidad del servidor.
- El p95 global lo domina el login de Rails (bcrypt), que no se cachea.

El beneficio real es la capacidad liberada en la base de datos, que es el único componente sin réplicas.

## b) Redis cae durante la carga (01:32:37 → 01:34:07 UTC, 90 s)

| Métrica | Resultado |
|---|---|
| Errores en k6 / respuestas 5xx de Django | **0 % / 0** (12 118 peticiones, 50,4 req/s) |
| p95 / p99 global | 269 / 852 ms (cumple el umbral de 800 ms en el p95) |
| Lecturas del catálogo durante la caída | 3 213, todas con resultado `error` de caché, es decir, **servidas desde PostgreSQL** |
| Transacciones/s en PostgreSQL: antes → durante la caída | 0,6 → **68,6** (vuelve a la carga sin caché) |
| p95 del catálogo en el servidor: antes → durante | 9,6 → 10,0 ms |
| Alerta | **RedisCaido** en firing |

**Conclusión.** La degradación es elegante: ningún usuario vio un error.
- `core/cache.py` atrapa el fallo de Redis y la vista lee de PostgreSQL.
- Gracias al timeout de 250 ms, y a que el DNS de un contenedor detenido falla al instante, la latencia casi no cambia.
- El costo se ve en la base, que absorbe de golpe toda la carga del catálogo (×100).
- Al volver Redis, la caché se llenó sola sin intervención.

## c) Rails completo caído (01:35:49 → 01:37:30 UTC, 101 s)

Tráfico durante la prueba: el catálogo se consulta cada 0,5 s y se publica una reseña cada 5 s. Cada reseña genera un evento de reputación hacia Rails.

| Momento (UTC) | Qué pasó |
|---|---|
| 01:35:49 | Se apagan rails-1 y rails-2 |
| 01:36:09 / 01:36:29 / 01:36:39 | El breaker pasa a **Abierto** en django-1, en reputation-worker y en django-2. Cada proceso abre el suyo al acumular 3 fallos |
| 01:36:09 → 01:37:39 | El outbox sube de 0 a **15 eventos pendientes**. Las reseñas se siguen creando (201) |
| 01:37:30 | Se encienden rails-1 y rails-2 |
| 01:38:29 | reputation-worker reenvía los pendientes en su ciclo de 60 s: **outbox = 0** y el breaker del worker y de django-2 vuelve a **Cerrado** |
| 01:38:49 | django-1 vuelve a **Cerrado** con la siguiente reseña (semiabierto → prueba OK → cerrado) |

| Métrica | Resultado |
|---|---|
| Catálogo (Django) durante toda la prueba | **365 / 365 respuestas 200** |
| Reseñas publicadas | **36 / 36 respuestas 201**. Latencia media de 0,67 s y máxima de 3,98 s: las primeras llamadas esperan timeouts y reintentos hasta que el breaker se abre; después responden sin esperar |
| Eventos `review:*` aplicados en Rails | 0 → **36**: igual al número de reseñas, **sin perder ni duplicar** ninguno |
| Aperturas del breaker | 13: django-1 6, django-2 5, worker 2. Cada prueba en semiabierto con Rails aún caído lo vuelve a abrir |
| Llamadas a Rails | 15 reintentos con backoff y 7 cortadas por el breaker (`short_circuit`) |
| Alertas | **CircuitBreakerAbierto** (django-1 y django-2) y **ReplicaCaida** (rails-1 y rails-2) |

**Conclusión.**
- Con todo Rails caído, la tienda siguió vendiendo y mostrando el catálogo.
- El circuit breaker evitó que cada petición esperara 3 s a Rails.
- El outbox transaccional garantizó que ningún evento de reputación se perdiera.
- Al volver Rails todo se recuperó solo: los breakers se cerraron con la siguiente llamada y el worker vació el outbox en menos de un ciclo.
- El `eventId` impidió que algún reintento contara dos veces.

Hay un efecto secundario esperado: durante la caída la reputación del vendedor queda desactualizada hasta 60 s después de que vuelva Rails (consistencia eventual).

## d) Idempotencia de `POST /api/transactions/`

| Caso | Respuesta | Transacciones creadas |
|---|---|---|
| Mismo POST dos veces seguidas (p-502) | 201 y luego 201 con `Idempotent-Replayed: true`, **el mismo id** `tx-1796174694137` | **1**. Stock 1 → 0, descontado una vez |
| Dos POST **simultáneos** con la misma clave (p-302) | Los dos 201 con **el mismo id** `tx-1796174695285` | **1**. El índice único de PostgreSQL resolvió la carrera |
| La misma clave para otro producto | **422**: "La Idempotency-Key ya se usó para otra compra." | 0 |

**Conclusión.** Un doble clic, un reintento del navegador o una red que repite el POST ya no crean compras duplicadas. El frontend reutiliza la clave mientras el intento de compra no termine (`App.tsx`).

Prueba complementaria: al reenviar a Rails el evento `sale_completed:tx-1796174590945` ya aplicado, respondió `duplicate: true` y el contador siguió en 312 ventas. La idempotencia también funciona en la llamada de Django a Rails.

## e) Backup y restauración (base `techswap_products`)

| Paso | Hora (UTC) | Resultado |
|---|---|---|
| Se crea el dato `p-drp-antes-…` | 01:25:10 | GET → 200 |
| Backup manual (`docker compose exec backup /scripts/backup.sh`) | 01:25:12 | 2 archivos: products de 49,6 KB y community de 18,9 KB, en 0 s cada uno |
| Se crea el dato `p-drp-despues-…` | 01:25:12 | (no está en el backup) |
| **Desastre:** `DROP TABLE products_review, products_product CASCADE` | 01:25:13 | `GET /api/products/` → **500** |
| `infra/backup/restore.sh django latest` | 01:25:13 → 01:25:26 | Detener → `pg_restore` → vaciar caché → encender: **13 s** |
| Verificación | 01:25:27 | Catálogo **200**; `p-drp-antes` → **200** (volvió); `p-drp-despues` → **404** (perdido) |

| | Objetivo | Medido |
|---|---|---|
| **RTO** (restaurar la base dañada) | ≤ 15 min | **13 s** (14 s desde el desastre hasta el servicio sano). No incluye el tiempo de detección |
| **RPO** | ≤ 1 h | **1 h** por diseño (backup cada hora). En la prueba se perdió exactamente lo escrito después del último backup |

**Conclusión.** El backup se puede restaurar de verdad, el proceso está automatizado y se mide. La debilidad es que los backups viven en el mismo disco que la base: no protegen ante la pérdida de la VM. Ver [`../drp.md`](../drp.md), secciones 3.5 y 4.

## Archivos de evidencia

| Archivo | Contenido |
|---|---|
| `paso4-a-cache-k6.{txt,json}`, `paso4-a-cache-prometheus.txt` | k6 con caché y métricas comparadas con la prueba B del paso 3 |
| `paso4-b-redis-k6.{txt,json}`, `paso4-b-redis-prometheus.txt`, `paso4-b-redis-eventos.txt` | k6 con Redis caído, métricas antes y durante la caída, horas |
| `paso4-c-rails.txt`, `paso4-c-rails-sondeo.csv` | Series del breaker y del outbox, conteos, alertas; cada sonda con su hora, código y latencia |
| `paso4-d-idempotencia.txt` | Las 3 pruebas de idempotencia |
| `paso4-e-backup.txt` | Backup, desastre, restauración y tiempos |
