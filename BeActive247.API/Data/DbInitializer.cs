using BeActive247.API.Enums;
using BeActive247.API.Models;
using Microsoft.EntityFrameworkCore;

namespace BeActive247.API.Data;

public static class DbInitializer
{
    public static async Task InitializeAsync(IServiceProvider services, IConfiguration config, ILogger logger)
    {
        using var scope = services.CreateScope();
        var authDb = scope.ServiceProvider.GetRequiredService<AuthDbContext>();
        var appDb = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        Prepare(authDb);
        Prepare(appDb);
        await SeedAdminAsync(authDb, config, logger);
        await SynchronizeRoleAssignmentsAsync(authDb);
    }

    private static async Task SynchronizeRoleAssignmentsAsync(AuthDbContext authDb)
    {
        var users = await authDb.Users.ToListAsync();
        var assignments = await authDb.UserRoles.ToDictionaryAsync(x => x.UserId);

        foreach (var user in users)
        {
            if (assignments.TryGetValue(user.Id, out var assignment))
            {
                assignment.Role = user.Role;
            }
            else
            {
                authDb.UserRoles.Add(new UserRoleAssignment
                {
                    UserId = user.Id,
                    Role = user.Role
                });
            }
        }

        await authDb.SaveChangesAsync();
    }

    // Uses migrations when they exist, otherwise creates the schema directly.
    private static void Prepare(DbContext db)
    {
        if (db.Database.GetMigrations().Any()) db.Database.Migrate();
        else db.Database.EnsureCreated();
    }

    // Exactly one admin account. appsettings.json (AdminSeed) is the source of truth:
    // the admin is created if missing, and email/password are re-synced if they were changed.
    private static async Task SeedAdminAsync(AuthDbContext authDb, IConfiguration config, ILogger logger)
    {
        var email = config["AdminSeed:Email"]?.Trim().ToLowerInvariant();
        var password = config["AdminSeed:Password"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            logger.LogWarning("AdminSeed:Email / AdminSeed:Password are not configured; admin not seeded.");
            return;
        }

        var admin = await authDb.Users.FirstOrDefaultAsync(x => x.Role == UserRole.Admin);
        if (admin is null)
        {
            // Email may already belong to a non-admin account.
            if (await authDb.Users.AnyAsync(x => x.Email == email))
            {
                logger.LogError("Cannot seed admin: {Email} is already used by a non-admin account.", email);
                return;
            }
            authDb.Users.Add(new AppUser
            {
                FullName = config["AdminSeed:FullName"] ?? "Administrator",
                Email = email,
                Phone = config["AdminSeed:Phone"] ?? "",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
                Role = UserRole.Admin,
                IsActive = true
            });
            await authDb.SaveChangesAsync();
            var seededAdmin = await authDb.Users.SingleAsync(x => x.Email == email);
            authDb.UserRoles.Add(new UserRoleAssignment { UserId = seededAdmin.Id, Role = UserRole.Admin });
            await authDb.SaveChangesAsync();
            logger.LogInformation("Admin account created for {Email}", email);
            return;
        }

        var changed = false;
        if (admin.Email != email) { admin.Email = email; changed = true; }
        if (!admin.IsActive) { admin.IsActive = true; changed = true; }
        if (!BCrypt.Net.BCrypt.Verify(password, admin.PasswordHash)) { admin.PasswordHash = BCrypt.Net.BCrypt.HashPassword(password); changed = true; }
        var roleAssignment = await authDb.UserRoles.SingleOrDefaultAsync(x => x.UserId == admin.Id);
        if (roleAssignment is null)
            authDb.UserRoles.Add(new UserRoleAssignment { UserId = admin.Id, Role = UserRole.Admin });
        else
            roleAssignment.Role = UserRole.Admin;

        if (changed || roleAssignment is null)
        {
            await authDb.SaveChangesAsync();
            logger.LogInformation("Admin account synced with AdminSeed settings for {Email}", email);
        }
    }
}
