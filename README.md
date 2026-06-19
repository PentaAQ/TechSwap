# TechSwap

Marketplace de hardware de segunda mano orientado a desarrolladores de software. Incluye catálogo con filtros técnicos, custodia (escrow), foro comunitario, solicitudes de hardware y analítica de demanda.

## Estructura del monorepo

```
TechSwap/
├── frontend/          React 19 + TypeScript + Vite + Tailwind v4  (:5173)
├── backend/
│   ├── django/        Productos, transacciones, reseñas, demanda     (:8000)
│   └── rails/         Auth JWT, perfiles, foro, solicitudes         (:3001)
└── docs/              Documentación de evaluación y pruebas de usuario
```

## Documentación detallada

- [Backend (setup completo, auth JWT, túneles)](backend/README.md)
- [Frontend (estructura, scripts, módulos)](frontend/README.md)
- [Django](backend/django/README.md)
- [Rails](backend/rails/README.md)

## Arranque rápido en local

Necesitas **tres terminales** (una por servicio).

**Terminal 1 — Django**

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

**Terminal 2 — Rails**

```powershell
cd backend\rails
bundle install
copy .env.example .env
bundle exec rails db:create db:migrate db:seed
bundle exec rails server -p 3001
```

**Terminal 3 — Frontend**

```powershell
cd frontend
pnpm install
pnpm dev
```

Visita http://localhost:5173 e inicia sesión con `buyer@techswap.dev`, `hexcore@techswap.dev` o `silicon@techswap.dev` (contraseña `demo1234`).

## Variables de entorno

Los archivos `.env` **no se suben al repositorio**. Copia los templates antes de arrancar:

| Servicio | Template |
| -------- | -------- |
| Django | `backend/django/.env.example` → `.env` |
| Rails | `backend/rails/.env.example` → `.env` |
| Frontend | `frontend/.env.example` (opcional en dev; el proxy de Vite enruta las APIs) |

Rails y Django comparten `JWT_SHARED_SECRET` para validar el mismo token JWT.

## Subir a GitHub

1. Crea un repositorio **privado** en GitHub sin README ni `.gitignore`.
2. Conecta el remoto y haz push:

```powershell
git remote add origin https://github.com/TU_USUARIO/TechSwap.git
git branch -M main
git push -u origin main
```

Con **GitHub Desktop**: File → Add local repository → selecciona esta carpeta → Publish repository → Private.
