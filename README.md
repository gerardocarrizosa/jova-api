# Jova API

Backend del POS de **Jova** (cafetería local). NestJS 11 + TypeORM + PostgreSQL, con
**DDD + Clean Architecture** y un contrato **offline-first** basado en idempotencia.

## Stack

- **NestJS 11** (Node + TypeScript, `strict`)
- **TypeORM** sobre **PostgreSQL 16** (migraciones, sin `synchronize`)
- **JWT propio** (`@nestjs/jwt` + Passport) con roles `administrator` / `employee`
- **argon2** para hashing de contraseñas
- **class-validator** en los DTOs de entrada
- **Swagger** en `/docs`

## Arquitectura

Cada módulo se divide en capas con dependencias en un solo sentido:

```
presentation → application → domain
infrastructure ──implementa──▶ interfaces de domain/application
domain: puro, sin decoradores de NestJS/TypeORM
```

Bounded contexts (dominios):

| Dominio       | Responsabilidad                                                         |
| ------------- | ----------------------------------------------------------------------- |
| **identity**  | Autenticación y roles (JWT, guards)                                     |
| **catalog**   | Categorías, productos e imágenes                                        |
| **sales**     | Venta confirmada, pago, folio y ticket (corazón del sistema)            |
| **reporting** | Consultas de solo lectura (CQRS-lite) sobre las tablas de Sales         |
| **shared**    | `Money` (centavos), `DomainError`, `Uuid`, paginación, config, DB, HTTP |

Decisiones clave:

- **Dinero en centavos** (enteros), nunca floats — value object `Money`.
- **Idempotencia (offline-first):** el cliente genera el `id` (UUID) de la venta.
  Un `POST /sales` repetido con el mismo `id` devuelve la venta existente (`200` en
  lugar de `201`). La cola de sincronización vive en el cliente, no en la API.
- **Snapshot de venta:** cada renglón congela nombre y precio del producto. Editar o
  borrar un producto no altera el historial ni los tickets.
- **Precio autoritativo del servidor:** el cliente manda `productId + quantity`; el
  precio lo pone la API desde Catalog.
- **Sales no importa entidades de Catalog** — se comunica por el puerto `ProductCatalog`.

## Puesta en marcha

Requisitos: Node 20+, Docker.

```bash
cp .env.example .env          # ajusta credenciales/secretos si hace falta
docker compose up -d db       # Postgres 16 (o `docker compose --profile full up` para API+DB)
npm install
npm run start:dev             # las migraciones se aplican solas al arrancar
npm run seed                  # usuarios admin/employee + categorías de ejemplo
```

- API: `http://localhost:5000/api`
- Swagger: `http://localhost:5000/docs`
- Health: `GET /api/health`

Usuarios sembrados (por defecto, configurables por env):

| Rol           | Email                 | Password       |
| ------------- | --------------------- | -------------- |
| administrator | `admin@jova.local`    | `Admin123!`    |
| employee      | `employee@jova.local` | `Employee123!` |

## Variables de entorno

Ver `.env.example`. Las principales:

| Var                               | Descripción                                               |
| --------------------------------- | --------------------------------------------------------- |
| `DB_HOST/PORT/USER/PASSWORD/NAME` | Conexión PostgreSQL                                       |
| `JWT_SECRET`                      | Secreto de firma del JWT                                  |
| `JWT_EXPIRES_IN`                  | Vigencia del token (p. ej. `12h` — un turno, por offline) |
| `UPLOADS_DIR`                     | Carpeta de imágenes de productos (adapter local)          |
| `BUSINESS_NAME`                   | Nombre del negocio para el ticket                         |
| `PORT`                            | Puerto HTTP                                               |

## Endpoints (resumen)

Prefijo global: `/api`. Detalle completo en Swagger.

| Método            | Ruta                                                                                       | Rol         |
| ----------------- | ------------------------------------------------------------------------------------------ | ----------- |
| POST              | `/auth/login`                                                                              | público     |
| GET               | `/auth/me`                                                                                 | autenticado |
| GET               | `/categories` · POST/PATCH/DELETE `/categories(/:id)`                                      | ver / admin |
| GET               | `/products` (`?search=&categoryId=&active=&page=&limit=`) · `/products/:id`                | autenticado |
| POST/PATCH/DELETE | `/products(/:id)` · PATCH `/products/:id/status`                                           | admin       |
| POST/DELETE       | `/products/:id/images(/:imageId)`                                                          | admin       |
| POST              | `/sales` (idempotente por `id`)                                                            | autenticado |
| GET               | `/sales` (`?from=&to=&page=`) · `/sales/:id` · `/sales/:id/ticket`                         | autenticado |
| GET               | `/reports/today` · `/reports/summary?from=&to=` · `/reports/top-products?from=&to=&limit=` | admin       |

Los errores de negocio (`DomainError`) se traducen a HTTP en un filtro global con
formato consistente `{ statusCode, code, message, path, timestamp }`.

## Base de datos

Migraciones TypeORM (se ejecutan al arrancar; también manualmente):

```bash
npm run migration:run       # aplicar pendientes
npm run migration:revert    # revertir la última
npm run migration:generate -- src/shared/infrastructure/database/migrations/NombreMigracion
```

Tablas: `users`, `categories`, `products`, `product_images`, `orders`,
`order_items`, `payments` (+ secuencia `orders_folio_seq` para el folio).

## Testing

```bash
npm test          # unitarios: dominio (Money, Payment, Order) + use cases con fakes
npm run test:e2e  # e2e (supertest) contra Postgres: login, venta, idempotencia, reportes
npm run lint      # ESLint (type-checked)
```

Los tests e2e requieren la base de datos levantada (`docker compose up -d db`).

## Fuera de alcance (Fase 1)

Frontend Next.js/PWA, sincronización cliente (IndexedDB/service worker), impresión
ESC/POS real y facturación.
