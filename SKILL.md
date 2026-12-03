# BeActive247 Backend — Project Skill

## Purpose

This skill defines how an AI coding assistant should understand, maintain, and extend the BeActive247 backend. Treat the existing ASP.NET Core API implementation as the source of truth. Make focused changes and preserve working behavior.

## Project overview

- Product: BeActive247 booking platform API.
- Runtime: ASP.NET Core 8 Web API (`BeActive247.API`).
- Persistence: Entity Framework Core 8 with SQL Server.
- Databases: `BeActive247` (`AppDbContext`) for operational data and `AuthDb` (`AuthDbContext`) for accounts and role assignments.
- Authentication: JWT Bearer; role authorization uses `Customer`, `Driver`, and `Admin`.
- Real-time: SignalR hub at `/hubs/ride`.
- API documentation: Swagger at `/swagger` in the configured environment.
- IDs: entity primary keys and API/entity foreign-key identifiers are `Guid`. Do not reintroduce integer identifiers.

## Architecture and file ownership

- `Controllers/`: HTTP routes, authorization attributes, request binding, and response codes.
- `DTOs/Requests.cs`, `DTOs/Responses.cs`: API request/response contracts. Prefer DTOs over exposing persistence entities.
- `Models/Entities.cs`: EF Core entities and relationships.
- `Enums/Enums.cs`: domain enum values. JSON serializes enums as strings.
- `Data/AppDbContext.cs`, `Data/AuthDbContext.cs`: database schemas and mappings.
- `Data/DbInitializer.cs`: database initialization, seed data, and admin/role initialization.
- `Services/Interfaces/Contracts.cs`: service interfaces.
- `Services/Implementations/`: business logic implementations.
- `Hubs/RideHub.cs`: authenticated real-time ride updates.
- `Middleware/ExceptionMiddleware.cs`: centralized exception handling.

## Existing API areas

- Authentication: customer registration, driver registration, login, current user, FCM token.
- Vehicles: customer vehicle list/create/update/delete.
- Bookings: fare estimate, create, list own bookings, get own booking, cancel, rate completed ride.
- Drivers: profile, document upload/list, online/offline, offer accept/reject, current/history bookings, trip arrival/start/complete/cancel, cash received, earnings.
- Admin: dashboard, drivers and approval, document verification, bookings and manual assignment, customers and account activation, pricing, commissions and settlement, promo codes, support tickets, daily reports, role management.
- Geo: address search and reverse geocoding.
- Support: create and list own support tickets.

Before adding or changing a route, inspect its controller's `[Route]`, `[Authorize]`, and HTTP method attributes. Preserve ownership checks and role restrictions.

## Mandatory development rules

1. Read the relevant controller, DTO, entity, service interface, implementation, and DbContext before editing a feature.
2. Keep business rules in services when the existing architecture uses a service; controllers should remain thin.
3. Use `Guid` for identifiers, including route parameters, DTO IDs, claims, and relationships.
4. Use async EF Core calls and pass `CancellationToken` where the surrounding API supports it.
5. Enforce authorization and resource ownership on every user-specific read/write. A valid JWT alone does not prove that a resource belongs to the caller.
6. Validate request data and return consistent HTTP status codes. Do not silently change existing response shapes.
7. When changing entities or relationships, update EF Core mappings and initialization/migration strategy. `EnsureCreated` does not migrate an existing schema.
8. Keep `AppDbContext` operational data separate from `AuthDbContext` account data. There are no cross-database foreign keys; user references are GUID values.
9. Preserve enum string serialization and JWT role claim behavior.
10. For SignalR changes, preserve authenticated access and verify booking membership/driver ownership before allowing updates.
11. Do not log passwords, password hashes, JWTs, OTPs, private user data, or uploaded document contents.
12. Do not commit secrets, local configuration credentials, database connection strings, generated uploads, or build artifacts.
13. Do not claim a feature is tested unless the relevant build/tests or manual API checks were actually run.

## Configuration and security requirements

- Configure SQL Server connection strings using local user secrets, environment variables, or a deployment secret manager.
- Set a strong `Jwt:Key` (at least 32 bytes) and production `Jwt:Issuer` / `Jwt:Audience` values. Never rely on the development fallback key in production.
- Configure a strong `AdminSeed:Password`; never commit a real admin password.
- Review CORS before deployment. The current `DevClients` policy allows any origin with credentials and is development-only; replace it with an explicit frontend-origin allowlist for production.
- Review file upload validation, storage location, file size/type limits, and public static-file exposure before production use.
- Replace console SMS/notification and local file-storage implementations with production providers only when the required provider credentials and product requirements are known.
- Keep Swagger exposure and developer exception details appropriate to the environment.

## Build and run

From the repository root:

```bash
dotnet restore BeActive247.API/BeActive247.API.csproj
dotnet build BeActive247.API/BeActive247.API.csproj
 dotnet run --project BeActive247.API/BeActive247.API.csproj
```

Open `/swagger` on the local API host to inspect endpoints. Use a test database; do not point local experiments at production data.

## Database safety

The repository's README documents a GUID migration from integer identifiers and warns that the current `EnsureCreated` setup does not transform an existing database. Never drop or recreate a production database. For development, use a disposable database. For production, create and review a deliberate migration that consistently maps every old identifier and dependent foreign key.

## Git workflow

- Work on the intended branch and inspect `git status` before staging.
- Never stage secrets or local environment files.
- Use small, descriptive commits.
- Before pushing, run `dotnet build` and review `git diff --cached`.
- Configure Git author identity with `git config user.name` and `git config user.email` (use `--global` only if desired for all repositories).

## Definition of done

A backend change is complete only when:

- The API builds successfully.
- Relevant authorization and ownership rules are preserved.
- Request/response contracts are documented or reflected in Swagger.
- Database changes have a safe schema strategy.
- Relevant endpoint flows have been tested or clearly identified as untested.
- No secrets or generated files are included in the commit.
- The README or this skill is updated if setup or architecture materially changes.
