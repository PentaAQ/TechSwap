# Paso 3 – Pruebas de elasticidad y tolerancia a fallos

**Fecha:** 2026-12-02 (UTC).
**Entorno:**
- Mac Apple Silicon con Colima: VM Linux de 4 CPU y 6 GB.
- Cada réplica de Django y de Rails limitada a **1 CPU y 512 MB**.

**Herramienta:** k6 1.1.0 en contenedor, entrando por la red `publica` contra el gateway Nginx. Para repetirlas: `infra/loadtest/pruebas-elasticidad.sh todas`.

## Escenario de carga (`infra/loadtest/techswap.js`)

Perfil de usuarios virtuales (VUs), 4 min en total:

| Etapa | Duración | VUs |
|---|---|---|
| Calentamiento | 30 s | 0 → 10 |
| Subida a carga normal | 30 s | 10 → 30 |
| Carga normal | 1 min | 30 |
| Subida al pico | 30 s | 30 → 60 |
| Pico | 1 min | 60 |
| Bajada | 30 s | 60 → 0 |

Cada usuario repite este ciclo: lista productos → abre un producto → lista hilos del foro → en el 20 % de las iteraciones hace login. Entre pasos hace pausas de 0,3 a 1 s.

Umbrales: **p95 < 800 ms** y **errores < 1 %**. No hubo que ajustarlos: el Mac soportó la carga.

## Resultados

| Métrica (k6, vista del cliente) | A: 1 réplica por backend | B: 2 réplicas por backend | C: 2 réplicas, se apaga django-1 |
|---|---|---|---|
| Peticiones totales | 8 511 | 12 298 | 12 221 |
| **Throughput (req/s)** | **35,4** | **50,9** | **50,7** |
| Iteraciones completas | 2 652 | 3 847 | 3 814 |
| Latencia p50 | 5 ms | 4 ms | 4 ms |
| **Latencia p95** | **2 257 ms** ✗ | **246 ms** ✓ | **263 ms** ✓ |
| Latencia p99 | 4 505 ms | 703 ms | 776 ms |
| Latencia máxima | 6 444 ms | 1 706 ms | 2 169 ms |
| **% de errores** | **0,00 %** ✓ | **0,00 %** ✓ | **0,00 %** ✓ |
| p95 listar productos (Django) | 16 ms | 13 ms | 12 ms |
| p95 detalle de producto (Django) | 12 ms | 10 ms | 9 ms |
| p95 foro (Rails) | 3 389 ms | 56 ms | 65 ms |
| p95 login (Rails) | 4 171 ms | 1 088 ms | 1 162 ms |
| ¿Cumple los umbrales? | **No** (p95) | **Sí** | **Sí** |

| Métrica (Prometheus, vista del servidor) | A | B | C |
|---|---|---|---|
| CPU máx. de Rails (% del límite) | rails-1: **100 %** | rails-1: 67 % · rails-2: 70 % | rails-1: 75 % · rails-2: 68 % |
| CPU máx. de Django (% del límite) | django-1: 12 % | 9 % · 9 % | django-1: 8 % · django-2: 19 % |
| CPU máx. de PostgreSQL | 2 % | 3 % | 4 % |
| Peticiones atendidas (Django) | django-1: 5 327 | 3 972 / 3 872 | django-1: 1 918 / django-2: 5 795 |
| Peticiones atendidas (Rails) | rails-1: 3 272 | 2 330 / 2 302 | 2 360 / 2 361 |
| p95 en el servidor, Rails | 1,81 s | 0,48 s | 0,53 s |
| p95 en el servidor, Django | 10 ms | 10 ms | 10 ms |
| Respuestas 5xx | 0 | 0 | 0 |
| Alertas en firing | ReplicaCaida (django-2 y rails-2, apagadas a propósito) | ninguna | ReplicaCaida (django-1) |

### Línea de tiempo de la prueba C (UTC, de Prometheus)

| Hora | Evento |
|---|---|
| 00:59:50 | Empieza la carga |
| 01:02:06 | `docker compose stop django-1`, durante la subida al pico |
| 01:02:10 | `up{instance="django-1"} = 0`: el panel de estado lo muestra **DOWN** (unos 4 s) |
| 01:02:10 → 01:02:35 | Alerta **ReplicaCaida** en estado *pending* |
| 01:02:40 | Alerta **ReplicaCaida** en *firing* (34 s después del apagado) |
| 01:02:10 → 01:03:10 | django-2 pasa de unas 14 a **53 req/s** y absorbe todo el tráfico de Django |
| 01:03:08 | `docker compose start django-1` |
| 01:03:15 | django-1 vuelve a **UP** y la alerta se resuelve |
| 01:03:40 | El reparto vuelve a equilibrarse, con unas 16 req/s cada réplica |
| 01:03:52 | Termina la carga: **0 errores** en 12 221 peticiones |

## Conclusión

**Con 2 réplicas el sistema escala.** Con la misma carga (60 usuarios en el pico), pasar de 1 a 2 réplicas por backend dio estos resultados:
- El **throughput sube un 44 %** (de 35,4 a 50,9 req/s).
- El **p95 baja un 89 %** (de 2 257 a 246 ms, unas 9 veces más rápido).
- El **p99 baja un 84 %**.

Con 1 réplica no se cumple el objetivo de p95 < 800 ms; con 2 sí, con holgura. Hay un detalle: con 1 réplica el throughput es menor porque los usuarios esperan más cada respuesta, no porque fallen peticiones.

**El cuello de botella es Rails.** El login usa bcrypt, que es costoso a propósito, y con una sola réplica rails-1 llegó al **100 % de su CPU**. Eso arrastró también al foro (p95 de 3,4 s), porque las dos operaciones comparten el mismo proceso. Con 2 réplicas, cada una quedó entre el 67 % y el 75 %. Django, en cambio, nunca pasó del 19 % de CPU: su segunda réplica aporta sobre todo disponibilidad, no capacidad.

**Al apagar django-1 a mitad de la carga no se perdió ni una petición** (0 errores en 12 221). Nginx detectó la caída y reintentó en django-2, que absorbió todo el tráfico de Django (hasta 53 req/s, con un 19 % de CPU). El p95 apenas varió: 263 ms frente a 246 ms. El monitoreo reaccionó así:
- El panel marcó la réplica como **DOWN** en unos **4 s**.
- La alerta **ReplicaCaida** se activó a los **34 s**, como se esperaba con `for: 30s`.
- Al encender django-1 volvió a recibir tráfico en menos de 10 s, sin intervención manual.

## Archivos de evidencia

| Archivo | Contenido |
|---|---|
| `prueba-{a,b,c}-k6.txt` | Salida completa de k6: umbrales, checks y todas las métricas |
| `prueba-{a,b,c}-k6.json` | Resumen de k6 en JSON (`--summary-export`) |
| `prueba-{a,b,c}-prometheus.txt` | CPU, memoria, peticiones por réplica, 5xx, alertas y disponibilidad durante cada prueba |
| `prueba-{a,b,c}-eventos.txt` | Horas (UTC) de inicio, fin y apagado/encendido, para ubicar cada prueba en Grafana |
| `prueba-c-linea-de-tiempo.txt` | Series de `up`, `ALERTS` y req/s por réplica durante el apagado de django-1 |
