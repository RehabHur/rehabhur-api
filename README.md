# RehabHur

Sistema de telerehabilitación con dos aplicaciones:

- `rehabhur/`: frontend React + Vite + TypeScript.
- `rehabhur-api/`: API REST Express 5 + Prisma 7 + PostgreSQL.

## Requisitos

- Node.js 20 o superior.
- PostgreSQL 14 o superior.
- npm.

## Puesta en marcha local

### 1. Base de datos

Crear la base (por ejemplo `rehabhur_dev`) y configurar `rehabhur-api/.env` a partir de `.env.example`.

```sql
CREATE DATABASE rehabhur_dev;
```

Para usar [Neon](https://neon.tech/), copiar desde **Connect** la cadena pooled en `DATABASE_URL` (host con `-pooler`) y la cadena directa en `DIRECT_URL` (sin `-pooler`). Agregar `sslmode=require` a ambas URLs. La API usa la conexión pooled; Prisma usa la directa para aplicar migraciones (`npm run db:migrate`).

### 2. API

```powershell
cd rehabhur-api
npm ci
# completar .env con DATABASE_URL, JWT_SECRET y CORS_ORIGIN
npm run db:migrate
npm run db:seed        # datos de demostración (borra y recrea)
npm run dev
```

La API queda en `http://localhost:3000` y el health check en `/health`.

Usuarios de demostración del seed (contraseña `Password123`):

| Rol | Email |
| --- | --- |
| Admin | admin@rehabhur.com |
| Docente | docente@rehabhur.com |
| Estudiante | estudiante@rehabhur.com |
| Paciente | paciente@rehabhur.com |

### 3. Frontend

```powershell
cd rehabhur
npm ci
# .env: VITE_API_URL=http://localhost:3000/api/v1
npm run dev
```

El frontend queda en `http://localhost:5173`.

## Roles y permisos

- **admin**: gestiona personas, comisiones, ejercicios y programas.
- **docente**: evalúa programas y consulta comisiones/personas.
- **estudiante**: crea programas para sus pacientes y los envía a revisión.
- **paciente**: solo ve los programas aprobados que tiene asignados.

Los programas pasan por los estados `DRAFT → PENDING → APPROVED/REJECTED`.

## Scripts útiles

```powershell
# API
npm run typecheck
npm run build
npm test
npm run db:migrate
npm run db:seed
npm run db:bootstrap   # no destructivo: crea admin/ejercicios/comisiones si faltan

# Frontend
npm run typecheck
npm run build
npm run lint
```

## Despliegue

El repositorio incluye `render.yaml` (API + PostgreSQL) y `rehabhur/vercel.json` (frontend).

### API en Render

1. Crear el Blueprint desde `render.yaml`.
2. Completar `CORS_ORIGIN` con la URL del frontend de Vercel.
3. El build aplica migraciones automáticamente (`prisma migrate deploy`).
4. Para crear el primer administrador en una base nueva, ejecutar una vez en la Shell de Render:

```bash
npm run db:bootstrap
```

Variables importantes en producción: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `COOKIE_SAME_SITE=none`, `COOKIE_SECURE=true`.

### Frontend en Vercel

1. Importar el repositorio y elegir `rehabhur` como *Root Directory*.
2. Definir `VITE_API_URL=https://<servicio-api>.onrender.com/api/v1`.
3. Desplegar. `vercel.json` ya configura el fallback SPA.

> Las cookies de refresh viajan entre sitios distintos, por eso producción usa `SameSite=None; Secure`. Si el navegador bloquea cookies de terceros, iniciar sesión desde el dominio de la API o habilitar cookies de terceros para el sitio.
