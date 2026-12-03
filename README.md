# BeActive247 API

ASP.NET Core 8 Web API for the BeActive247 booking platform.

## Architecture

- `Controllers/` — HTTP endpoints and request/response handling.
- `DTOs/` — API contracts.
- `Models/` — persistence entities.
- `Data/` — Entity Framework Core contexts and database initialization.
- `Services/Interfaces/` — service contracts.
- `Services/Implementations/` — service implementations.
- `Hubs/` — SignalR ride updates.
- `Middleware/` — cross-cutting HTTP concerns.

The application uses constructor injection and service interfaces (`IAuthService`,
`IBookingService`, `IFareService`, `IPaymentService`, `IFileStorage`, and others)
to keep implementation details replaceable and responsibilities separated.

## Identifier standard

All entity primary keys and entity/API foreign-key identifiers use `Guid`.
Numeric values such as page numbers, ride counts, years of experience, stars,
hours, and pricing values remain numeric because they are not identifiers.

This is a breaking API/database change:
- Route identifiers now use GUID values (for example `/api/bookings/{guid}`).
- Request DTO identifier fields now accept GUID values.
- JWT `NameIdentifier` claims now contain GUID strings.
- Existing integer-ID databases cannot be used with this model as-is.

## AuthDb role management

`AuthDbContext` now contains `UserRoles` (the role-management table). Each row
maps a user GUID to their effective `UserRole`, assignment timestamp, and
optional assigning administrator GUID. A unique index on `UserId` enforces
one effective role per user. The existing `AppUser.Role` value is kept in sync
for authentication and JWT role claims.

Admin endpoints:

- `GET /api/admin/roles` — list users and their assigned roles.
- `PUT /api/admin/roles/{userId}` — update a user's role.

Example request body:

```json
{
  "role": "Driver"
}
```

The role endpoints require an Admin JWT. The last administrator cannot be
demoted through this endpoint. Existing user role assignments are backfilled
at application startup.

## Database setup after the GUID migration

The original project uses `EnsureCreated` when no EF migrations exist.
`EnsureCreated` does not alter an existing database. Because this change
converts existing integer keys and foreign keys to GUIDs, take a database
backup and create fresh databases (or write a dedicated data migration that
maps every old integer ID to a GUID and updates every dependent foreign key)
before running this version.

For a clean development reset, drop the old `BeActive247` and `BeActive247Auth`
databases, then start the API. The initializer will create the new schema and
seed the configured administrator and pricing rules.

Do not drop production databases. A production migration must preserve and
translate the old IDs consistently across both databases and all dependent
records.

## Configuration and run

1. Configure SQL Server connection strings in `appsettings.json` or environment variables.
2. Set a strong `Jwt:Key` and secure `AdminSeed:Password` through environment variables or a secrets provider.
3. Run:

```bash
dotnet restore
dotnet build
dotnet run --project BeActive247.API/BeActive247.API.csproj
```

Swagger is available at `/swagger` in the configured environment.
