# TechSwap Community Service (Rails)

Rails 7 API-only service that owns **identity** and **community** features:

- Authentication (signup / login / me) — issues the JWTs both backends trust.
- User profiles
- Forum threads
- Hardware requests ("wanted" posts)

The marketplace catalog, escrow transactions, and demand analytics live in the
sibling **Django** service.

## Stack

- Ruby 3.3
- Rails 7.1 (API-only)
- SQLite (default for local dev)
- `jwt` for HS256 token signing
- `bcrypt` (`has_secure_password`) for password hashing
- `rack-cors` for CORS
- `dotenv-rails` to load `.env` in dev/test

## Prerequisites — Install Ruby on Windows

This service has not yet been bundled because Ruby isn't installed on this
machine. Once you install it, every file is ready to go.

1. Download **Ruby+DevKit 3.3.x (x64)** from https://rubyinstaller.org/downloads/
2. Run the installer; on the last screen accept the default to run the
   `ridk install` step (option 3 — MSYS2 + base development toolchain).
3. Verify in a fresh PowerShell:
   ```powershell
   ruby --version   # should print 3.3.x
   gem  --version
   ```
4. Install Bundler:
   ```powershell
   gem install bundler
   ```

## Setup

```powershell
cd backend\rails

bundle install

copy .env.example .env

# En Windows NO uses solo `bin\rails` (abre el diálogo "Abrir con").
# Usa una de estas opciones:
bundle exec rails db:create db:migrate db:seed
# o:  bin\rails.bat db:create db:migrate db:seed
# o:  ruby bin\rails db:create db:migrate db:seed

bundle exec rails server -p 3001
```

The server listens on http://localhost:3001.

## Endpoints

| Method | Path | Auth | Notes |
| ------ | ---- | ---- | ----- |
| POST | `/api/v1/auth/signup` | public | Body: `{ username, email, password, role }` |
| POST | `/api/v1/auth/login` | public | Body: `{ email, password }` → `{ token, user }` |
| GET | `/api/v1/auth/me` | JWT | Returns the current user |
| GET | `/api/v1/users/:username` | public | |
| PATCH | `/api/v1/users/:username` | JWT | Owner only |
| GET | `/api/v1/forum/threads` | public | Optional `?category=` |
| POST | `/api/v1/forum/threads` | JWT | |
| PATCH | `/api/v1/forum/threads/:id/upvote` | JWT | |
| GET | `/api/v1/requests` | public | |
| POST | `/api/v1/requests` | JWT | |
| PATCH | `/api/v1/requests/:id` | JWT (owner) | Update fields, change `status` |
| DELETE | `/api/v1/requests/:id` | JWT (owner) | Soft-close (sets `status: Closed`) |

## Demo accounts (seeded)

| Email | Password | Role |
| ----- | -------- | ---- |
| `hexcore@techswap.dev` | `demo1234` | seller |
| `silicon@techswap.dev` | `demo1234` | seller |
| `voltage@techswap.dev` | `demo1234` | seller |
| `buyer@techswap.dev` | `demo1234` | buyer |

## JWT Contract (shared with Django)

Tokens are HS256-signed with `JWT_SHARED_SECRET`. Payload:

```json
{
  "user_id": "u-001",
  "username": "hexcore_dev",
  "email": "hexcore@techswap.dev",
  "role": "seller",
  "iat": 1750000000,
  "exp": 1750086400
}
```

Set the **same** `JWT_SHARED_SECRET` in both `backend/django/.env` and
`backend/rails/.env` so a token from Rails is accepted by Django.
