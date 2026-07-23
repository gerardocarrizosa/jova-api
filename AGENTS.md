# AGENTS.md — jova-api

Backend POS para Jova (cafetería). NestJS 11 + TypeORM + PostgreSQL.

## Arquitectura

- **DDD + Clean Architecture**: cada módulo se divide en capas con dependencia unidireccional.
  ```
  presentation → application → domain
  infrastructure ──implementa──▶ interfaces de domain/application
  ```
- **Domain puro**: sin decoradores de NestJS/TypeORM. Entidades, value objects, errores y reglas de negocio viven aquí.
- **Bounded contexts**: `identity`, `catalog`, `sales`, `reporting`, `shared`.
- **Reporting es CQRS-lite**: solo lectura, no tiene dominio propio.
- **Módulos internos via Symbols**: repositorios y puertos se exponen/inyectan por tokens (`Symbol('...')` o constantes), no por clases concretas. Ejemplo: `CATEGORY_REPOSITORY`, `PRODUCT_CATALOG`, `FILE_STORAGE`.
- **Evita acoplamiento entre contextos**: `sales` no conoce entidades de `catalog`; se comunica por el puerto `ProductCatalog`.

## Stack y herramientas

- NestJS 11, TypeScript 5.7, strict mode.
- TypeORM + PostgreSQL 16. Migraciones obligatorias (`synchronize: false`).
- Passport/JWT propio, roles `administrator` / `employee`.
- argon2, class-validator, Swagger (`/docs`), Prettier, ESLint (type-checked).
- Path aliases: `@shared/*`, `@modules/*`.

## Estructura de un módulo

```
modules/<name>/
  domain/              # entidades, value objects, repository interfaces, errores
  application/         # use cases, puertos, commands, views, queries
    ports/               # interfaces de salida (driven)
    use-cases/             # clases @Injectable con un método execute(...)
  infrastructure/        # implementación de puertos/repositorios
    persistence/           # ORM entities, mappers, repositorios TypeORM
    catalog/               # adapters (ej. consulta a otro contexto)
  presentation/          # controllers, DTOs, guards, decorators
  <name>.module.ts
```

## Reglas de codificación

### Dominio

- Entidades de dominio son **inmutables**: `private constructor` + `static create(...)` y `static restore(...)`.
- `create` valida invariantes; `restore` solo rehidrata desde persistencia.
- Value objects: `Money`, `Uuid`. Usarlos siempre; no pasar primitivos sueltos por el dominio.
- **Nunca floats para dinero**: `Money` almacena centavos (enteros). Solo `toDecimal()` en la capa de presentación/respuesta.
- Errores de negocio heredan de `DomainError` (`@shared/domain/domain-error`).
  - `DomainValidationError` → 400
  - `NotFoundError` → 404
  - `ConflictError` → 409
  - `UnauthorizedError` → 401
- El dominio no conoce HTTP ni códigos de estado. Traducción centralizada en `GlobalExceptionFilter`.

### Aplicación

- Un use case por archivo bajo `application/use-cases/`.
- Método principal: `execute(input): Promise<output>`.
- Use cases reciben puertos/repositorios inyectados por token.
- `views.ts` transforma entidades de dominio a DTOs de salida (solo lectura).
- No devolver ORM entities desde use cases. Siempre mapear a dominio o a views.

### Infraestructura

- ORM entities llevan el sufijo `.orm-entity.ts` y decoradores de TypeORM.
- Mappers separados (`*.mapper.ts`) entre ORM entities y entidades de dominio.
- Repositorios implementan la interfaz del dominio. Lógica de persistencia, no de negocio.
- Naming strategy: `snake_case` en BD (`SnakeNamingStrategy`).

### Presentación

- Controllers delegan inmediatamente a use cases; sin lógica de negocio.
- DTOs de entrada validan con `class-validator`.
- Swagger: `@ApiTags`, `@ApiOperation`, `@ApiOkResponse`/`@ApiCreatedResponse` en endpoints.
- Autenticación/roles con el decorador `@Auth(...roles)`.
- Prefijo global: `/api`. Imágenes servidas en `/uploads/`.

### Offline-first / idempotencia

- El cliente genera el UUID de la venta (`id`).
- `POST /sales` es idempotente: si `id` ya existe, devuelve `200` con la venta existente; si no, `201`.
- Los reenvíos concurrentes se resuelven con un unique constraint y fallback a `findById`.
- La cola de sincronización vive en el cliente, no en la API.

### Ventas

- Precio autoritativo del servidor: el cliente envía `productId + quantity`; la API resuelve el precio actual de Catalog.
- Cada renglón de venta guarda snapshot de `productName` y `unitPrice` en el momento de la venta.
- Folio generado por secuencia PostgreSQL (`orders_folio_seq`).
- Las ventas no se editan; status fijo `completed`.

## Tests

- Unitarios: dominio (`*.spec.ts` en `src/`) y use cases con fakes/in-memory.
- E2E: `test/*.e2e-spec.ts` contra PostgreSQL real. Usar `createTestApp()` de `test/setup-app.ts`.
- Los tests unitarios de use cases no tocan base de datos ni TypeORM.
- Mockear puertos con implementaciones mínimas en memoria.
- E2E: crear datos con nombres únicos para evitar colisiones entre corridas.
- Comandos: `npm test`, `npm run test:e2e`, `npm run lint`.
- NUNCA correr tests e2e. Al menos que se especifique.

## Base de datos

- Migraciones TypeORM: `npm run migration:generate -- src/shared/infrastructure/database/migrations/NombreMigracion`.
- Se ejecutan automáticamente al arrancar (`migrationsRun: true`).
- CLI de TypeORM usa `src/shared/infrastructure/database/data-source.ts`.
- La app usa `TypeOrmModule.forRootAsync` con `autoLoadEntities`.

## Configuración

- Variables de entorno validadas con `class-validator` en `src/shared/infrastructure/config/env.validation.ts`.
- La app no inicia si la config es inválida.
- Ver `.env.example` para variables requeridas.

## Estilo

- Prettier: `singleQuote`, `trailingComma: all`.
- ESLint: type-checked, relajado en tests para `any` de supertest.
- TypeScript: `strict`, `moduleResolution: nodenext`, `isolatedModules`.
- No usar `any` nunca; regla desactivada por compatibilidad, no por invitación.
- Preferir `import type` para imports solo de tipos.

## Cosas que no hacer

- No exponer ORM entities desde controllers.
- No poner lógica de negocio en controllers, repositories o mappers.
- No usar `synchronize: true`.
- No cruzar dependencias de un bounded context a otro (usar puertos).
- No devolver el `passwordHash` o datos sensibles en views.
- No editar productos para cambiar ventas históricas (snapshot garantizado).
- No correr tests e2e NUNCA. Al menos que se especifique.

