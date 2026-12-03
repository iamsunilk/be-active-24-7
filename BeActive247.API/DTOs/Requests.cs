using System.ComponentModel.DataAnnotations;
using BeActive247.API.Enums;

namespace BeActive247.API.DTOs;
public record RegisterRequest([Required,MaxLength(120)] string FullName,[Required,EmailAddress] string Email,[Required] string Phone,[Required,MinLength(8)] string Password);
public record DriverRegisterRequest(string FullName,string Email,string Phone,string Password,string LicenseNumber,int ExperienceYears,bool CanDriveManual,bool CanDriveAutomatic);
public record LoginRequest([Required,EmailAddress] string Email,[Required] string Password);
public record VehicleRequest(string Brand,string Model,string PlateNumber,TransmissionType Transmission,bool IsDefault);
public record EstimateRequest(BookingType Type,double PickupLat,double PickupLng,double? DropLat,string? DropAddress,double? DropLng,int? BookedHours,int? BookedDays,DateTime ScheduledAt);
public record CreateBookingRequest(Guid VehicleId,BookingType Type,string PickupAddress,double PickupLat,double PickupLng,string? DropAddress,double? DropLat,double? DropLng,DateTime ScheduledAt,int? BookedHours,int? BookedDays);
public record StartTripRequest(string Otp);
public record LocationRequest(double Lat,double Lng);
public record RatingRequest(int Stars,string? Comment);
public record SupportRequest(Guid? BookingId,string Subject,string Message);
public record AssignDriverRequest(Guid DriverId);
public record SettleCommissionRequest(Guid? DriverId,List<Guid>? CommissionIds);
public record TicketUpdateRequest(TicketStatus Status,string? AdminReply);
public record PricingUpdateRequest(decimal BaseFare,decimal PerHourRate,decimal PerKmRate,int MinHours,decimal NightChargePercent,decimal ExtraHourRate,decimal OutstationDailyAllowance,decimal CommissionPercent,bool IsActive);
public class DriverUploadRequest
{
    [Required] public DocumentType Type { get; set; }
    [Required] public IFormFile File { get; set; } = default!;
}

public record RoleUpdateRequest(UserRole Role);
