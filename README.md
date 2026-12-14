# ShopVerse API – Phase 2

Backend starter for a single-owner ShopVerse store.

## Requirements
- Node.js 20+ (Node 24 is fine)
- pnpm
- MongoDB running locally or a MongoDB connection URI

## Install and run (PowerShell)

```powershell
cd ShopVerse
mkdir shopverse-api
cd shopverse-api
```

Extract/copy this folder's contents into `shopverse-api`, then:

```powershell
pnpm install
Copy-Item .env.example .env
```

Edit `.env`. Set a long, unique `JWT_ACCESS_SECRET` and an `ADMIN_PASSWORD` with at least 12 characters. Do not commit `.env`.

Start MongoDB, then:

```powershell
pnpm dev
```

Health check: `http://localhost:4000/api/health`

## Create the first admin

Call this once:

```http
POST http://localhost:4000/api/auth/setup
```

It reads the initial admin name, email, and password from `.env`. After the first admin is created, the setup endpoint returns `409` and cannot create another admin.

Then log in:

```http
POST http://localhost:4000/api/auth/login
Content-Type: application/json

{
  "email": "admin@shopverse.local",
  "password": "your-admin-password"
}
```

Use the returned access token on admin endpoints:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

## API endpoints

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/health` | Public |
| POST | `/api/auth/setup` | One-time setup |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Admin |
| GET | `/api/categories` | Public active categories |
| GET | `/api/categories/admin/all` | Admin |
| POST | `/api/categories` | Admin |
| PATCH | `/api/categories/:id` | Admin |
| DELETE | `/api/categories/:id` | Admin |
| GET | `/api/products` | Public active products |
| GET | `/api/products/:id` | Public active product |
| GET | `/api/products/admin/all` | Admin |
| POST | `/api/products` | Admin |
| PATCH | `/api/products/:id` | Admin |
| DELETE | `/api/products/:id` | Admin |

Product list supports `page`, `limit`, `search`, and `category` query parameters.

## Notes
- This phase stores image URLs only. Image upload/storage will be added in a later phase.
- This starter uses short-lived JWT access tokens. Refresh-token rotation, password reset, audit logs, and production deployment hardening are not included yet.
- Configure `CLIENT_URL` to the exact frontend origin.
- For production, use HTTPS, a strong secret manager, stricter CORS, login-specific throttling, and a planned backup strategy.
