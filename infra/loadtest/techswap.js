// TechSwap – prueba de carga con k6 contra el gateway Nginx.
//
// Ejecutar (desde la raíz del repo, sin instalar nada en el host):
//   docker compose --profile loadtest run --rm k6 run /scripts/techswap.js
// Guardar el resumen para la evidencia:
//   docker compose --profile loadtest run --rm -e TEST_NAME=prueba-x k6 run \
//     --summary-export=/resultados/prueba-x.json /scripts/techswap.js
//
// Escenario de un usuario (cada iteración):
//   1. Lista productos             GET  /api/products/
//   2. Abre el detalle de uno      GET  /api/products/<id>/
//   3. Lista hilos del foro        GET  /api/v1/forum/threads
//   4. Inicia sesión (20 % de las iteraciones)
//                                  POST /api/v1/auth/login
// con pausas de "lectura" entre pasos. El login es minoritario porque bcrypt es
// caro a propósito (no es una operación que un usuario repita en cada clic).

import http from "k6/http";
import { check, group, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://nginx";
// Host público que envía el navegador (debe estar en DJANGO_ALLOWED_HOSTS).
// k6 entra por la red interna (http://nginx) para no pasar por el reenvío de
// puertos de Colima, pero se presenta como un cliente real de la tienda.
const PUBLIC_HOST = __ENV.PUBLIC_HOST || "localhost";
const LOGIN_RATIO = Number(__ENV.LOGIN_RATIO || 0.2);
// Multiplicador de VUs para ajustar la carga sin editar el script.
const SCALE = Number(__ENV.SCALE || 1);
const vus = (n) => Math.max(1, Math.round(n * SCALE));

export const options = {
  stages: [
    { duration: "30s", target: vus(10) }, // calentamiento
    { duration: "30s", target: vus(30) }, // subida a carga normal
    { duration: "1m", target: vus(30) },  // carga normal sostenida
    { duration: "30s", target: vus(60) }, // subida al pico
    { duration: "1m", target: vus(60) },  // pico sostenido
    { duration: "30s", target: 0 },       // bajada
  ],
  thresholds: {
    http_req_duration: ["p(95)<800"], // p95 global < 800 ms
    http_req_failed: ["rate<0.01"],   // < 1 % de errores
    // Por endpoint (informativo: ayuda a ver cuál se degrada primero).
    "http_req_duration{name:productos}": ["p(95)<800"],
    "http_req_duration{name:detalle}": ["p(95)<800"],
    "http_req_duration{name:foro}": ["p(95)<800"],
    "http_req_duration{name:login}": ["p(95)<1500"],
  },
  summaryTrendStats: ["avg", "min", "med", "p(90)", "p(95)", "p(99)", "max"],
  tags: { prueba: __ENV.TEST_NAME || "manual" },
};

const HOST = { Host: PUBLIC_HOST };
const get = (path, name) => http.get(`${BASE_URL}${path}`, { headers: HOST, tags: { name } });

// Se ejecuta una vez: obtiene los IDs reales de productos para el paso 2.
export function setup() {
  const res = get("/api/products/", "setup");
  const ids = res.status === 200 ? res.json().map((p) => p.id) : [];
  if (ids.length === 0) {
    throw new Error(`No se pudieron leer productos de ${BASE_URL} (HTTP ${res.status})`);
  }
  return { ids };
}

const think = (min, max) => sleep(min + Math.random() * (max - min));

export default function (data) {
  group("catalogo", () => {
    const list = get("/api/products/", "productos");
    check(list, { "productos 200": (r) => r.status === 200 });
    think(0.3, 1.0);

    const id = data.ids[Math.floor(Math.random() * data.ids.length)];
    const detail = get(`/api/products/${encodeURIComponent(id)}/`, "detalle");
    check(detail, { "detalle 200": (r) => r.status === 200 });
    think(0.3, 1.0);
  });

  group("comunidad", () => {
    const threads = get("/api/v1/forum/threads", "foro");
    check(threads, { "foro 200": (r) => r.status === 200 });
    think(0.3, 1.0);
  });

  if (Math.random() < LOGIN_RATIO) {
    group("login", () => {
      const login = http.post(
        `${BASE_URL}/api/v1/auth/login`,
        JSON.stringify({ email: "buyer@techswap.dev", password: "demo1234" }),
        { headers: { ...HOST, "Content-Type": "application/json" }, tags: { name: "login" } },
      );
      check(login, { "login 200 con token": (r) => r.status === 200 && !!r.json("token") });
      think(0.3, 1.0);
    });
  }
}
