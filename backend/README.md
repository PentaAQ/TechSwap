# TechSwap Backend (microservicios)

Dos servicios independientes que sustituyen los datos ficticios del frontend:

| Servicio | Stack | Puerto | Responsabilidad |
| -------- | ----- | ------ | --------------- |
| `backend/django/` | Python 3 · Django 5 · DRF · SQLite | **8000** | Catálogo de productos, transacciones de custodia (escrow), reseñas, analítica de demanda |
| `backend/rails/` | Ruby 3.3 · Rails 7 (API only) · SQLite | **3001** | Autenticación (JWT), perfiles, foro, solicitudes de hardware |

```
┌──────────────────┐
│  React (5173)    │
└────────┬─────────┘
         │
   ┌─────┴─────────────────────────┐
   │                               │
┌──▼────────────┐         ┌────────▼────────┐
│ Django (8000) │         │ Rails (3001)    │
│ products      │         │ auth (JWT)      │
│ transactions  │         │ users           │
│ demand        │         │ forum           │
└──┬────────────┘         │ requests        │
   │                      └────────┬────────┘
   │                               │
   ▼                               ▼
db.sqlite3            storage/development.sqlite3
```

## Auth flow

1. El frontend hace `POST /api/v1/auth/login` contra **Rails** y recibe un JWT.
2. El frontend guarda ese token y lo envía como `Authorization: Bearer <token>`
   en cada llamada a **Django** y **Rails**.
3. Ambos backends validan el JWT con el mismo `JWT_SHARED_SECRET` (HS256).

> Cambia `JWT_SHARED_SECRET` en los dos `.env` antes de cualquier despliegue.

## Base de datos

Cada servicio tiene su propia base **SQLite** local — no necesitas instalar ni
configurar nada para el desarrollo:

- `backend/django/db.sqlite3`
- `backend/rails/storage/development.sqlite3`

Para producción puedes cambiar a Postgres tocando solo
`backend/django/techswap/settings.py` y `backend/rails/config/database.yml`.

## Arrancar todo en local

Necesitas **dos terminales** abiertas (una por servicio).

### Terminal 1 — Django

```powershell
cd backend\django
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python manage.py migrate
python manage.py seed_db
python manage.py runserver 8000
```

### Terminal 2 — Rails

> Si no tienes Ruby instalado, sigue las instrucciones en
> [`backend/rails/README.md`](rails/README.md) para instalar
> RubyInstaller-with-DevKit antes del primer `bundle install`.

```powershell
cd backend\rails
bundle install
copy .env.example .env
bundle exec rails db:create db:migrate db:seed
bundle exec rails server -p 3001
```

### Terminal 3 — Frontend

```powershell
cd frontend
pnpm install
pnpm dev
```

Visita http://localhost:5173 y entra con `buyer@techswap.dev` /
`hexcore@techswap.dev` / `silicon@techswap.dev` (contraseña `demo1234`).

## Exponer con OpenTunnel (un solo túnel)

El frontend en desarrollo enruta las APIs y los archivos media a través de un
**proxy de Vite** (`/api/v1` → Rails, `/api` y `/media` → Django). Así puedes
compartir la app con una sola URL pública sin exponer los puertos 8000 ni 3001.

### CORS abierto

Ambos backends aceptan peticiones desde cualquier origen en desarrollo
(`CORS_ALLOW_ALL=true` en `.env`). Rails además acepta cualquier `Host` de
túnel (`RAILS_ALLOW_ALL_HOSTS=true`); sin esto Cloudflare/OpenTunnel devuelven
**403** en foro y solicitudes. El JWT viaja en el header `Authorization`, no
en cookies, así que es compatible con `origins "*"`.

### Arranque (4 terminales)

**Terminal 1 — Django** (escucha en todas las interfaces):

```powershell
cd backend\django
.\.venv\Scripts\Activate.ps1
python manage.py runserver 0.0.0.0:8000
```

**Terminal 2 — Rails**:

```powershell
cd backend\rails
bundle exec rails server -b 0.0.0.0 -p 3001
```

**Terminal 3 — Frontend** (proxy activo por defecto en dev):

```powershell
cd frontend
pnpm dev
```

Asegúrate de que `frontend/.env.local` **no** define `VITE_DJANGO_URL` ni
`VITE_RAILS_URL` (vacío = mismo origen → proxy de Vite).

**Terminal 4 — Túnel** (OpenTunnel, Cloudflare, ngrok, etc.):

```powershell
opentunnel http 5173
# o: cloudflared tunnel --url http://localhost:5173
```

> Tras cambiar la config de Rails, **reinicia** el servidor Rails (`Ctrl+C` y
> vuelve a ejecutar `rails server`).

Comparte la URL que devuelve OpenTunnel. Login, marketplace, foro y subida de
archivos funcionan sin abrir túneles adicionales para los backends.

### Rutas del proxy (Vite)

| Prefijo | Destino | Ejemplos |
| ------- | ------- | -------- |
| `/api/v1` | Rails :3001 | auth, forum, requests |
| `/api` | Django :8000 | products, transactions, demand |
| `/media` | Django :8000 | fotos subidas |

> `pnpm build` + despliegue estático no incluye este proxy; en producción haría
> falta un reverse proxy (nginx, etc.) con las mismas reglas de reenvío.
