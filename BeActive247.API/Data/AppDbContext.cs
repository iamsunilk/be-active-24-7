using BeActive247.API.Enums;
using BeActive247.API.Models;
using Microsoft.EntityFrameworkCore;

namespace BeActive247.API.Data;
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Driver> Drivers => Set<Driver>();
    public DbSet<DriverDocument> DriverDocuments => Set<DriverDocument>();
    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<BookingStatusHistory> BookingStatusHistories => Set<BookingStatusHistory>();
    public DbSet<TripLocation> TripLocations => Set<TripLocation>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<Commission> Commissions => Set<Commission>();
    public DbSet<Rating> Ratings => Set<Rating>();
    public DbSet<PricingRule> PricingRules => Set<PricingRule>();
    public DbSet<PromoCode> PromoCodes => Set<PromoCode>();
    public DbSet<SupportTicket> SupportTickets => Set<SupportTicket>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);

        b.Entity<Booking>()
        .HasOne(b => b.Vehicle)
        .WithMany()
        .HasForeignKey(b => b.VehicleId)
        .OnDelete(DeleteBehavior.NoAction);

        b.Entity<Vehicle>().HasIndex(x => new { x.CustomerId, x.PlateNumber }).IsUnique();
        b.Entity<Booking>().HasIndex(x => x.BookingCode).IsUnique();
        b.Entity<Driver>().HasIndex(x => new { x.IsOnline, x.ApprovalStatus });
        b.Entity<Booking>().HasIndex(x => new { x.Status, x.ScheduledAt });
        foreach (var entity in b.Model.GetEntityTypes())
            foreach (var property in entity.GetProperties().Where(p => p.ClrType == typeof(decimal) || p.ClrType == typeof(decimal?)))
                { property.SetPrecision(10); property.SetScale(2); }
        b.Entity<Driver>().HasIndex(x => x.UserId).IsUnique();
        b.Entity<Driver>().Property(x => x.RatingAverage).HasDefaultValue(0);
        b.Entity<PricingRule>().HasData(
            Rule(Guid.Parse("10000000-0000-0000-0000-000000000001"), BookingType.Hourly, 99, 120, 0, 2, 20, 130, 0, 20),
            Rule(Guid.Parse("10000000-0000-0000-0000-000000000002"), BookingType.OneWayDrop, 149, 0, 14, 0, 20, 0, 0, 20),
            Rule(Guid.Parse("10000000-0000-0000-0000-000000000003"), BookingType.RoundTrip, 149, 110, 0, 3, 20, 120, 0, 20),
            Rule(Guid.Parse("10000000-0000-0000-0000-000000000004"), BookingType.Outstation, 0, 0, 0, 0, 0, 100, 1200, 15),
            Rule(Guid.Parse("10000000-0000-0000-0000-000000000005"), BookingType.Daily, 0, 0, 0, 0, 0, 120, 900, 15)
        );
    }
    private static PricingRule Rule(Guid id, BookingType type, decimal baseFare, decimal hour, decimal km,
        int min, decimal night, decimal extra, decimal daily, decimal commission) => new()
    {
        Id=id, Type=type, BaseFare=baseFare, PerHourRate=hour, PerKmRate=km, MinHours=min,
        NightChargePercent=night, ExtraHourRate=extra, OutstationDailyAllowance=daily,
        CommissionPercent=commission, IsActive=true, CreatedAt=new DateTime(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc), UpdatedAt=new DateTime(2025, 1, 1, 0, 0, 0, DateTimeKind.Utc)
    };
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
