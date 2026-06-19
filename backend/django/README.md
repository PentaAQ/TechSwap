# TechSwap Products Service (Django)

REST API that owns the **marketplace catalog**, **escrow transactions**, and
**demand analytics** for TechSwap.

Identity (auth, users, forum, hardware requests) lives in the sibling Rails
service. This service simply trusts JWTs issued by Rails — both backends share
a `JWT_SHARED_SECRET`.

## Stack

- Python 3.11+
- Django 5.1
- Django REST Framework
- SQLite (default, swap via `DATABASE_URL` if you go to Postgres later)
- `django-cors-headers` for CORS
- `PyJWT` for token validation

## Setup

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

The server listens on http://localhost:8000.

## Endpoints

All responses are camelCase JSON matching the TypeScript types in
`frontend/src/types/index.ts`.

### Products

| Method | Path | Auth | Notes |
| ------ | ---- | ---- | ----- |
| GET | `/api/products/` | public | Filters: `category`, `condition`, `seller`, `min_price`, `max_price`, `q` |
| GET | `/api/products/<id>/` | public | |
| POST | `/api/products/` | seller JWT | Create listing |
| PATCH | `/api/products/<id>/` | seller JWT | Owner only |
| DELETE | `/api/products/<id>/` | seller JWT | Soft-delete (sets `active=false`) |
| GET | `/api/products/<id>/reviews/` | public | |
| POST | `/api/products/<id>/reviews/` | any JWT | |

### Transactions (escrow)

| Method | Path | Auth | Notes |
| ------ | ---- | ---- | ----- |
| GET | `/api/transactions/` | JWT | Returns the user's purchases AND sales |
| GET | `/api/transactions/<id>/` | JWT | |
| POST | `/api/transactions/` | buyer JWT | Body: `{ "productId": "p-101" }` |
| POST | `/api/transactions/<id>/ship/` | seller JWT | Body: `{ "trackingCode": "..." }` |
| POST | `/api/transactions/<id>/confirm/` | buyer JWT | Releases the escrow |
| POST | `/api/transactions/<id>/dispute/` | buyer JWT | Body: `{ "reason": "..." }` — auto-refunds |
| POST | `/api/transactions/<id>/review-submitted/` | buyer JWT | Marks `reviewSubmitted=true` |

### Demand

| Method | Path | Auth |
| ------ | ---- | ---- |
| GET | `/api/demand/` | public |

## JWT Validation

Tokens are issued by the Rails identity service (HS256) with the following
payload contract:

```json
{
  "user_id": "u-001",
  "username": "hexcore_dev",
  "email": "hexcore@techswap.dev",
  "role": "seller",
  "exp": 1750000000
}
```

Set `JWT_SHARED_SECRET` to the same value in both services' `.env` files.
