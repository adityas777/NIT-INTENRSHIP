# Task Management System

A production-ready multi-tenant task management REST API built with NestJS, PostgreSQL, Prisma, and Docker.

---

## Features

- Multi-tenancy with strict data isolation per organization
- Role-based access control (Admin / Member)
- JWT authentication with access + refresh token rotation
- Full task CRUD with audit logging
- Dockerized — runs with a single command

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20 |
| Framework | NestJS |
| Database | PostgreSQL 16 |
| ORM | Prisma |
| Auth | JWT (passport-jwt) |
| Containers | Docker + Docker Compose |

---

## Project Structure

```
task-management-system/
├── src/
│   ├── auth/                  # Signup, login, refresh, logout
│   │   ├── dto/
│   │   ├── strategies/        # JWT Passport strategy
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   └── auth.module.ts
│   ├── tasks/                 # Task CRUD + audit logs
│   │   ├── dto/
│   │   ├── tasks.controller.ts
│   │   ├── tasks.service.ts
│   │   └── tasks.module.ts
│   ├── organizations/         # Org info + member listing
│   ├── common/
│   │   ├── guards/            # JwtAuthGuard, RolesGuard
│   │   ├── decorators/        # @CurrentUser(), @Roles()
│   │   └── filters/           # Global HTTP exception filter
│   ├── prisma/                # PrismaService (global module)
│   └── main.ts
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── migrations/
├── Dockerfile
├── docker-compose.yml
├── postman_collection.json
└── .env.example
```

---

## Prerequisites

Make sure you have these installed before starting:

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) — download and install, then **open it and wait for the engine to start** (whale icon in taskbar goes still)
- [Git](https://git-scm.com/)
- [Postman](https://www.postman.com/downloads/) (optional, for testing)

---

## Setup & Run

### Step 1 — Clone the repository

```bash
git clone https://github.com/adityas777/NIT-INTENRSHIP.git
cd NIT-INTENRSHIP/task-management-system
```

### Step 2 — Create environment file

```bash
# Windows
copy .env.example .env

# Mac / Linux
cp .env.example .env
```

The default values in `.env` work out of the box with Docker. No changes needed.

### Step 3 — Start Docker Desktop

Open Docker Desktop and wait until the bottom status bar shows **"Engine running"**.

### Step 4 — Build and start the app

```bash
docker-compose up --build
```

This will:
1. Pull the PostgreSQL 16 image
2. Build the NestJS app image
3. Run database migrations automatically
4. Start the API on port 3000

**First run takes ~3 minutes.** You'll know it's ready when you see:

```
task-app  | All migrations have been successfully applied.
task-app  | Application running on port 3000
```

### Step 5 — Verify it's running

Open a browser and go to:
```
http://localhost:3000/api/auth/signup
```
You should get a `404` or method-not-allowed response (not a connection error), which confirms the server is up.

---

## Testing the API

### Option A — Postman (recommended)

1. Open Postman
2. Click **Import** → select `postman_collection.json` from the project root
3. Run **Signup** to create an admin user
4. Run **Login** — the collection auto-saves the token via test scripts
5. All other requests use the token automatically

### Option B — PowerShell

**Signup (creates org + first user as Admin)**
```powershell
Invoke-WebRequest -Uri "http://localhost:3000/api/auth/signup" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"email":"admin@acme.com","password":"password123","organizationName":"Acme Corp"}'
```

**Login and save token**
```powershell
$res = Invoke-WebRequest -Uri "http://localhost:3000/api/auth/login" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"email":"admin@acme.com","password":"password123"}' | ConvertFrom-Json

$token = $res.accessToken
```

**Create a task**
```powershell
Invoke-WebRequest -Uri "http://localhost:3000/api/tasks" `
  -Method POST `
  -ContentType "application/json" `
  -Headers @{Authorization="Bearer $token"} `
  -Body '{"title":"My first task","description":"Testing RBAC","status":"TODO"}'
```

**List tasks**
```powershell
Invoke-WebRequest -Uri "http://localhost:3000/api/tasks" `
  -Headers @{Authorization="Bearer $token"} | ConvertFrom-Json
```

### Option C — curl (Mac / Linux / Git Bash)

**Signup**
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@acme.com","password":"password123","organizationName":"Acme Corp"}'
```

**Login**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@acme.com","password":"password123"}'
```

**Create task** (replace `<token>` with accessToken from login)
```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"title":"My first task","status":"TODO"}'
```

---

## API Reference

### Auth endpoints

| Method | Endpoint | Auth required | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | No | Register + create or join an org |
| POST | `/api/auth/login` | No | Login, returns token pair |
| POST | `/api/auth/refresh` | No | Rotate access + refresh tokens |
| POST | `/api/auth/logout` | Yes | Invalidate refresh token |

**Signup body**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "organizationName": "Acme Corp"
}
```
> First user in an org becomes **Admin**. All subsequent users become **Member**.

---

### Task endpoints

| Method | Endpoint | Auth required | Admin | Member |
|---|---|---|---|---|
| POST | `/api/tasks` | Yes | Create any task | Create own task |
| GET | `/api/tasks` | Yes | See all org tasks | See own tasks only |
| GET | `/api/tasks/:id` | Yes | Any task in org | Own tasks only |
| PUT | `/api/tasks/:id` | Yes | Any task in org | Own tasks only |
| DELETE | `/api/tasks/:id` | Yes | Any task in org | Own tasks only |
| GET | `/api/tasks/:id/logs` | Yes | Any task in org | Own tasks only |

**Task status values:** `TODO` · `IN_PROGRESS` · `DONE`

---

### Organization endpoints

| Method | Endpoint | Auth required | Role |
|---|---|---|---|
| GET | `/api/organizations/me` | Yes | Any |
| GET | `/api/organizations/members` | Yes | Admin only |

---

## Database Schema

```
Organization
  id, name, createdAt, updatedAt

User
  id, email, password, role (ADMIN|MEMBER), refreshToken
  organizationId → Organization

Task
  id, title, description, status (TODO|IN_PROGRESS|DONE)
  createdById → User
  organizationId → Organization

TaskLog
  id, action (CREATED|UPDATED|DELETED), metadata, timestamp
  taskId → Task
  performedById → User
```

---

## RBAC Rules

| Action | Admin | Member |
|---|---|---|
| Create task | ✅ | ✅ |
| View all org tasks | ✅ | ❌ (own only) |
| Update any task | ✅ | ❌ (own only) |
| Delete any task | ✅ | ❌ (own only) |
| View members list | ✅ | ❌ |

---

## Stopping the app

```bash
docker-compose -f "path/to/task-management-system/docker-compose.yml" down
```

To also delete the database volume:
```bash
docker-compose down -v
```

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | set in docker-compose |
| `JWT_SECRET` | Access token signing secret | change in production |
| `JWT_EXPIRES_IN` | Access token expiry | `15m` |
| `JWT_REFRESH_SECRET` | Refresh token signing secret | change in production |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiry | `7d` |
| `PORT` | App port | `3000` |

> In Docker, all variables are set in `docker-compose.yml`. The `.env` file is only used for local development.
