using BeActive247.API.Enums;
using System.ComponentModel.DataAnnotations;

namespace BeActive247.API.Models;

public abstract class BaseEntity
{
    public Guid Id { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
public class AppUser : BaseEntity
{
    [MaxLength(120)] public string FullName { get; set; } = "";
    [MaxLength(180)] public string Email { get; set; } = "";
    [MaxLength(20)] public string Phone { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public UserRole Role { get; set; }
    public bool IsActive { get; set; } = true;
    public string? FcmToken { get; set; }
}
/// <summary>Auth database role assignment; one effective role is maintained per user.</summary>
public class UserRoleAssignment : BaseEntity
{
    public Guid UserId { get; set; }
    public UserRole Role { get; set; }
    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;
    public Guid? AssignedByUserId { get; set; }
}

public class Driver : BaseEntity
{
    public Guid UserId { get; set; } // refers to Users table in the Auth database (no FK across databases)
    public string LicenseNumber { get; set; } = "";
    public int ExperienceYears { get; set; }
    public bool CanDriveManual { get; set; }
    public bool CanDriveAutomatic { get; set; }
    public DriverApprovalStatus ApprovalStatus { get; set; } = DriverApprovalStatus.Pending;
    public bool IsOnline { get; set; }
    public double? CurrentLat { get; set; }
    public double? CurrentLng { get; set; }
    public DateTime? LastLocationAt { get; set; }
    public double RatingAverage { get; set; }
    public int TotalRides { get; set; }
    public ICollection<DriverDocument> Documents { get; set; } = new List<DriverDocument>();
}
public class DriverDocument : BaseEntity
{
    public Guid DriverId { get; set; }
    public Driver Driver { get; set; } = null!;
    public DocumentType Type { get; set; }
    public string FilePath { get; set; } = "";
    public bool IsVerified { get; set; }
    public string? Remarks { get; set; }
}
public class Vehicle : BaseEntity
{
    public Guid CustomerId { get; set; } // Auth database user id
    public string Brand { get; set; } = "";
    public string Model { get; set; } = "";
    public string PlateNumber { get; set; } = "";
    public TransmissionType Transmission { get; set; }
    public bool IsDefault { get; set; }
}
public class Booking : BaseEntity
{
    public string BookingCode { get; set; } = "";
    public Guid CustomerId { get; set; } // Auth database user id
    public Guid? DriverId { get; set; }
    public Driver? Driver { get; set; }
    public Guid VehicleId { get; set; }
    public Vehicle Vehicle { get; set; } = null!;
    public BookingType Type { get; set; }
    public BookingStatus Status { get; set; } = BookingStatus.Requested;
    public string PickupAddress { get; set; } = "";
    public double PickupLat { get; set; }
    public double PickupLng { get; set; }
    public string? DropAddress { get; set; }
    public double? DropLat { get; set; }
    public double? DropLng { get; set; }
    public DateTime ScheduledAt { get; set; }
    public bool IsScheduled { get; set; }
    public int? BookedHours { get; set; }
    public int? BookedDays { get; set; }
    public double EstimatedDistanceKm { get; set; }
    public decimal EstimatedFare { get; set; }
    public string TripOtp { get; set; } = "";
    public DateTime? StartedAt { get; set; }
    public DateTime? EndedAt { get; set; }
    public double? ActualDistanceKm { get; set; }
    public decimal? FinalFare { get; set; }
    public decimal? CommissionAmount { get; set; }
    public decimal? DriverEarning { get; set; }
    public string? CancelReason { get; set; }
    public Guid? CurrentOfferDriverId { get; set; }
    public DateTime? OfferExpiresAt { get; set; }
    public ICollection<BookingStatusHistory> StatusHistory { get; set; } = new List<BookingStatusHistory>();
}
public class BookingStatusHistory : BaseEntity
{
    public Guid BookingId { get; set; }
    public Booking Booking { get; set; } = null!;
    public BookingStatus Status { get; set; }
    public Guid? ChangedByUserId { get; set; }
    public string? Note { get; set; }
}
public class TripLocation : BaseEntity
{
    public Guid BookingId { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }
    public DateTime RecordedAt { get; set; } = DateTime.UtcNow;
}
public class Payment : BaseEntity
{
    public Guid BookingId { get; set; }
    public decimal Amount { get; set; }
    public PaymentMethod Method { get; set; } = PaymentMethod.Cash;
    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
}
public class Commission : BaseEntity
{
    public Guid BookingId { get; set; }
    public Guid DriverId { get; set; }
    public decimal Amount { get; set; }
    public CommissionStatus Status { get; set; } = CommissionStatus.Due;
    public DateTime? SettledAt { get; set; }
}
public class Rating : BaseEntity
{
    public Guid BookingId { get; set; }
    public Guid FromUserId { get; set; }
    public Guid ToUserId { get; set; }
    public int Stars { get; set; }
    public string? Comment { get; set; }
}
public class PricingRule : BaseEntity
{
    public BookingType Type { get; set; }
    public decimal BaseFare { get; set; }
    public decimal PerHourRate { get; set; }
    public decimal PerKmRate { get; set; }
    public int MinHours { get; set; }
    public decimal NightChargePercent { get; set; }
    public decimal ExtraHourRate { get; set; }
    public decimal OutstationDailyAllowance { get; set; }
    public decimal CommissionPercent { get; set; }
    public bool IsActive { get; set; } = true;
}
public class PromoCode : BaseEntity
{
    public string Code { get; set; } = "";
    public decimal DiscountPercent { get; set; }
    public decimal MaxDiscount { get; set; }
    public DateTime ValidFrom { get; set; }
    public DateTime ValidTo { get; set; }
    public bool IsActive { get; set; }
}
public class SupportTicket : BaseEntity
{
    public Guid UserId { get; set; }
    public Guid? BookingId { get; set; }
    public string Subject { get; set; } = "";
    public string Message { get; set; } = "";
    public TicketStatus Status { get; set; } = TicketStatus.Open;
    public string? AdminReply { get; set; }
}
