# TechSwap – Política de escalado

Esta política se basa en las pruebas de elasticidad del paso 3 ([`evidencias/resultados-paso3.md`](evidencias/resultados-paso3.md)). Cada réplica de Django y de Rails tiene 1 CPU y 512 MB.

## 1. Lo que midieron las pruebas

| Hallazgo | Dato | Qué implica |
|---|---|---|
| Rails se limita por CPU | Con 1 réplica, rails-1 llegó al 100 % de CPU y el p95 global subió a 2,26 s | La CPU de Rails es la señal principal para escalar |
| Una 2.ª réplica de Rails resuelve el pico | Con 2 réplicas: 67-75 % de CPU, p95 de 246 ms y +44 % de req/s | El escalado horizontal funciona de forma casi lineal |
| Costo del login | Unos 0,43 s de CPU por login (bcrypt). Una réplica de 1 CPU aguanta ≈ 2,3 logins/s al 100 %, o ≈ 1,6 logins/s al 70 % | Sirve para estimar capacidad: `réplicas Rails ≈ ⌈logins/s ÷ 1,6⌉` |
| Django tiene mucho margen | Máximo 19 %, incluso con una sola réplica atendiendo 53 req/s | Django escala por disponibilidad y por latencia, no por CPU |
| Tolerancia a fallos | Con django-1 apagado: 0 errores, p95 de 263 ms, alerta a los 34 s | El mínimo de 2 réplicas absorbe la caída de una |
| PostgreSQL no es el cuello | ≤ 4 % de CPU y menos de 10 conexiones | Hoy no limita. Revisar sus conexiones al subir el máximo de réplicas |

## 2. Política

### Réplicas por servicio

| Servicio | Mínimo | Máximo en 1 VM de 4 CPU | Máximo en la nube (varias VMs o nodos) | Motivo |
|---|---|---|---|---|
| Rails | **2** | 3 | 8 | El mínimo de 2 da alta disponibilidad. Rails es el servicio que se satura primero |
| Django | **2** | 3 | 6 | El mínimo de 2 da alta disponibilidad. Le basta poco CPU |
| Nginx (gateway) | 1 en la VM | 1 | 2 detrás de un balanceador gestionado | En la nube, el balanceador del proveedor sustituye la entrada única |
| PostgreSQL | 1 | 1 | 1 primaria + 1 réplica de lectura | Escala de forma vertical (ver 2.4) |

¿Por qué el máximo es 3 en una VM de 4 CPU? Cada réplica tiene 1 CPU de límite, y una 4.ª réplica competiría con PostgreSQL, Nginx y el monitoreo. Para pasar de 3 hay que agregar máquinas (escalado horizontal de la infraestructura).

Límite de conexiones a PostgreSQL:
- Cada réplica de Django abre hasta 3 conexiones (3 workers con `conn_max_age=60`).
- Cada réplica de Rails abre hasta 5 (`RAILS_MAX_THREADS`).
- Con 8 réplicas de Rails y 6 de Django serían 58 conexiones, por debajo de las 100 que permite PostgreSQL por defecto.

### Escalar hacia afuera (scale-out): +1 réplica

Se agrega una réplica si se cumple **cualquiera** de estas condiciones de forma sostenida:

| Señal | Umbral | Durante | Por qué este valor |
|---|---|---|---|
| CPU promedio del servicio (% del límite) | **> 70 %** | 3 min | En la prueba B, Rails trabajó al 67-75 % con p95 de 246 ms. Pasar del 70 % deja poco margen antes del 100 %, donde el p95 se dispara (prueba A) |
| Latencia p95 del servicio | **> 500 ms** | 3 min | El objetivo (SLO) es 800 ms. A los 500 ms se escala con tiempo antes de incumplirlo |
| Errores 5xx | **> 1 %** | 2 min | Solo si además la CPU está alta o el p95 subió. Si hay 5xx con CPU baja, es un fallo de la aplicación y escalar no lo arregla |

La alerta `CPUAltaContenedor` (> 80 % durante 2 min) es el último aviso: si salta, el escalado llegó tarde o ya se alcanzó el máximo.

### Escalar hacia adentro (scale-in): −1 réplica

Se quita una réplica solo si se cumplen **todas** estas condiciones durante **10 min**:
- CPU promedio del servicio **< 30 %**.
- p95 **< 200 ms**.
- 0 % de errores 5xx.
- Nunca se baja del mínimo de 2.

Las réplicas se quitan de una en una. Una réplica que se retira deja de recibir tráfico antes de apagarse, porque gunicorn y puma terminan las peticiones en curso al recibir SIGTERM.

### Tiempos de estabilización

| Parámetro | Valor | Motivo |
|---|---|---|
| Espera tras escalar hacia afuera | **3 min** | Una réplica nueva tarda unos 30 s en quedar healthy (el `start_period` de Rails) y luego la métrica de 1 min tiene que reflejar la carga repartida. Así se evita agregar varias réplicas por el mismo pico |
| Ventana para escalar hacia adentro | **10 min** | Evita el *flapping*: los picos de la prueba duraron entre 1 y 2 min |
| Paso | +1 / −1 réplica | Con 1 CPU por réplica, cada una suma ≈ 1,6 logins/s de capacidad |

### Escalado vertical: cuándo subir CPU o memoria en lugar de réplicas

| Situación | Acción |
|---|---|
| Memoria > 85 % del límite (alerta `MemoriaAltaContenedor`) | Subir la memoria de la réplica (512 MB → 1 GB). Más réplicas no lo arreglan, porque cada una tendría el mismo problema. Hoy usan 82-184 MB |
| El p95 de **una sola petición** es alto incluso sin carga, por ejemplo un login de ~0,3 s | Subir de 1 a 2 CPU por réplica: el login usa un solo hilo y no se acelera agregando réplicas |
| PostgreSQL: CPU > 70 % o conexiones > 80 % de `max_connections` | Primero vertical (más CPU y RAM). Después, una réplica de lectura o PgBouncer para agrupar conexiones |
| Se alcanzó el máximo de réplicas en la VM | Vertical de la VM (4 → 8 vCPU) o pasar a varias VMs (sección 3) |

## 3. Cómo se automatizaría en la nube (no implementado)

Hoy el escalado es **manual**. Para agregar una réplica hay que:
1. Agregar el servicio `django-3` o `rails-3` en `docker-compose.yml`, con su IP fija.
2. Agregar su línea `server` al upstream en `infra/nginx/nginx.conf`.
3. Ejecutar `docker compose up -d`.

Prometheus y Grafana ya entregan las señales que necesita la automatización.

### Opción A: grupo de instancias administrado (GCP MIG / AWS Auto Scaling Group)

- Cada VM ejecuta una réplica de Rails y una de Django a partir de una plantilla de instancia: la imagen con Docker y este compose, reducido a los backends.
- El **balanceador gestionado** reemplaza a Nginx como punto de entrada y usa los healthchecks `/health` (Rails) y `/` (Django).
- La base de datos pasa a un servicio administrado (Cloud SQL o RDS), de modo que las VMs no guardan estado.
- La regla del autoscaler sigue la política anterior:
  ```text
  GCP MIG autoscaler:
    minNumReplicas: 2           maxNumReplicas: 8
    cpuUtilization.target: 0.70
    customMetric (p95 desde Prometheus → Cloud Monitoring): target 0.5 s
    coolDownPeriodSec: 180
    scaleInControl: maxScaledInReplicas 1 / timeWindowSec 600
  AWS ASG: Target Tracking sobre CPUUtilization = 70 %, warmup 180 s,
           scale-in protegido con una alarma CloudWatch de 10 min.
  ```

### Opción B: Kubernetes con HPA

Un `Deployment` por backend, con `requests` y `limits` iguales a los de hoy (1 CPU y 512 Mi). Encima, un **HorizontalPodAutoscaler**:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata: { name: rails }
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: rails }
  minReplicas: 2
  maxReplicas: 8
  metrics:
    - type: Resource
      resource: { name: cpu, target: { type: Utilization, averageUtilization: 70 } }
    - type: Pods                     # p95 vía prometheus-adapter
      pods:
        metric: { name: http_request_duration_p95_seconds }
        target: { type: AverageValue, averageValue: "500m" }
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 60
      policies: [{ type: Pods, value: 1, periodSeconds: 180 }]
    scaleDown:
      stabilizationWindowSeconds: 600
      policies: [{ type: Pods, value: 1, periodSeconds: 300 }]
```

- El **Service** de Kubernetes reemplaza los upstreams estáticos de Nginx, y las *readiness probes* (`/health` y `/`) reemplazan `max_fails`.
- Las métricas son las mismas de este paso: Prometheus lee `/metrics`, y prometheus-adapter las expone al HPA.
- Si los nodos se llenan, el **Cluster Autoscaler** agrega nodos. Eso equivale al "máximo en la nube" de la tabla de la sección 2.

## 4. Cómo verificar que la política funciona

1. Ejecutar `infra/loadtest/pruebas-elasticidad.sh todas` después de cada cambio de capacidad.
2. Aceptar el cambio si en el pico se cumplen **p95 < 800 ms** y **errores < 1 %**, y si la CPU de Rails queda bajo el 70-75 %.
3. En Grafana ("TechSwap – Visión general"), las reglas de la sección 2 se leen en estos paneles:
   - **CPU por contenedor (% de su límite):** para escalar hacia afuera o hacia adentro.
   - **Latencia p95:** para comprobar el SLO.
   - **Errores 4xx/5xx:** para distinguir un problema de capacidad de un fallo de código.
