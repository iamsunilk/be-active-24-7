using BeActive247.API.DTOs;
using BeActive247.API.Enums;
using BeActive247.API.Models;
namespace BeActive247.API.Services;
public interface IAuthService { Task<AuthResponse> RegisterAsync(RegisterRequest r, UserRole role); Task<AuthResponse> RegisterDriverAsync(DriverRegisterRequest r); Task<AuthResponse> LoginAsync(LoginRequest r); }
public interface IFareService { Task<FareEstimate> EstimateAsync(EstimateRequest r); Task<(decimal fare,decimal commission,decimal earning)> FinalizeAsync(Booking booking); }
public interface IBookingService { Task<Booking> CreateAsync(Guid userId,CreateBookingRequest r); Task CancelAsync(Guid id,Guid userId,UserRole role,string? reason); }
public interface IPaymentService { Task MarkCashReceivedAsync(Guid bookingId,Guid driverId); }
public interface IFileStorage { Task<string> SaveAsync(Guid driverId,IFormFile file); }
public interface ISmsService { Task SendAsync(string phone,string message); }
public interface INotificationService { Task SendAsync(Guid userId,string title,string body); }
public interface IGeoService { Task<object> SearchAsync(string q,CancellationToken ct); Task<object> ReverseAsync(double lat,double lng,CancellationToken ct); }
