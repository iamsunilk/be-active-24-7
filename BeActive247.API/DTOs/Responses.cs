using BeActive247.API.Enums;
namespace BeActive247.API.DTOs;
public record AuthResponse(string Token,Guid UserId,string FullName,string Email,string Role);
public record FareEstimate(double DistanceKm,decimal BaseFare,decimal NightCharge,decimal EstimatedFare,decimal CommissionEstimate,decimal DriverEarningEstimate);
public record BookingResponse(Guid Id,string BookingCode,BookingStatus Status,BookingType Type,decimal EstimatedFare,decimal? FinalFare,string PickupAddress,string? DropAddress,DateTime ScheduledAt,string TripOtp);
