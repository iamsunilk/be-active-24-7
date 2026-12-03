using BeActive247.API.Models;
using Microsoft.EntityFrameworkCore;

namespace BeActive247.API.Data;

/// <summary>Separate database that stores login accounts (customers, drivers, admin).</summary>
public class AuthDbContext(DbContextOptions<AuthDbContext> options) : DbContext(options)
{
    public DbSet<AppUser> Users => Set<AppUser>();
    public DbSet<UserRoleAssignment> UserRoles => Set<UserRoleAssignment>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);
        b.Entity<AppUser>().HasIndex(x => x.Email).IsUnique();
        b.Entity<UserRoleAssignment>().HasIndex(x => x.UserId).IsUnique();
        b.Entity<UserRoleAssignment>()
            .HasOne<AppUser>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }

    public override int SaveChanges()
    {
        Stamp();
        return base.SaveChanges();
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        Stamp();
        return base.SaveChangesAsync(cancellationToken);
    }

    private void Stamp()
    {
        foreach (var e in ChangeTracker.Entries<BaseEntity>())
        {
            if (e.State == EntityState.Added) e.Entity.CreatedAt = DateTime.UtcNow;
            if (e.State is EntityState.Added or EntityState.Modified) e.Entity.UpdatedAt = DateTime.UtcNow;
        }
    }
}
