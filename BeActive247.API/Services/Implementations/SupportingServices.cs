using BeActive247.API.Data;
using BeActive247.API.Models;
using Microsoft.EntityFrameworkCore;
namespace BeActive247.API.Services;
public class CashPaymentService(AppDbContext db) : IPaymentService
{
    public async Task MarkCashReceivedAsync(Guid bookingId,Guid driverId)
    {
        var b=await db.Bookings.SingleOrDefaultAsync(x=>x.Id==bookingId && x.DriverId==driverId && x.Status==Enums.BookingStatus.Completed)
            ?? throw new KeyNotFoundException("Completed booking not found for this driver.");
        var payment=await db.Payments.SingleOrDefaultAsync(x=>x.BookingId==bookingId);
        if(payment is null) db.Payments.Add(new Payment{BookingId=bookingId,Amount=b.FinalFare??b.EstimatedFare,Method=Enums.PaymentMethod.Cash,Status=Enums.PaymentStatus.Paid});
        else payment.Status=Enums.PaymentStatus.Paid;
        if(!await db.Commissions.AnyAsync(x=>x.BookingId==bookingId))
            db.Commissions.Add(new Commission{BookingId=bookingId,DriverId=driverId,Amount=b.CommissionAmount??0,Status=Enums.CommissionStatus.Due});
        await db.SaveChangesAsync();
    }
}
public class ConsoleSmsService(ILogger<ConsoleSmsService> log) : ISmsService
{ public Task SendAsync(string phone,string message){log.LogInformation("SMS adapter placeholder to {Phone}: {Message}",phone,message);return Task.CompletedTask;} }
public class LogNotificationService(ILogger<LogNotificationService> log) : INotificationService
{ public Task SendAsync(Guid userId,string title,string body){log.LogInformation("Notification to user {UserId}: {Title} - {Body}",userId,title,body);return Task.CompletedTask;} }
public class LocalFileStorage(IWebHostEnvironment env) : IFileStorage
{
    public async Task<string> SaveAsync(Guid driverId,IFormFile file)
    {
        if(file.Length==0 || file.Length>5*1024*1024) throw new InvalidOperationException("File must be between 1 byte and 5 MB.");
        var ext=Path.GetExtension(file.FileName).ToLowerInvariant();
        if(ext is not (".jpg" or ".jpeg" or ".png" or ".pdf")) throw new InvalidOperationException("Only JPG, PNG and PDF files are allowed.");
        var folder=Path.Combine(env.WebRootPath??Path.Combine(env.ContentRootPath,"wwwroot"),"uploads",driverId.ToString());
        Directory.CreateDirectory(folder); var name=Guid.NewGuid()+ext; var path=Path.Combine(folder,name);
        await using var stream=File.Create(path); await file.CopyToAsync(stream);
        return $"/uploads/{driverId}/{name}";
    }
}
public class DispatchBackgroundService(IServiceScopeFactory scopeFactory,ILogger<DispatchBackgroundService> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while(!stoppingToken.IsCancellationRequested)
        {
            try
            {
                using var scope=scopeFactory.CreateScope();
                var db=scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var now=DateTime.UtcNow;
                var pending=await db.Bookings.Include(b=>b.Vehicle).Where(b=>b.Status==Enums.BookingStatus.Searching &&
                    (!b.IsScheduled || b.ScheduledAt<=now.AddMinutes(30))).ToListAsync(stoppingToken);
                foreach(var b in pending)
                {
                    if(b.CreatedAt<now.AddMinutes(-5)){b.Status=Enums.BookingStatus.NoDriverFound;b.StatusHistory.Add(new BookingStatusHistory{Status=b.Status,Note="No eligible driver found within dispatch window"});continue;}
                    var drivers=await db.Drivers.Where(d=>d.IsOnline && d.ApprovalStatus==Enums.DriverApprovalStatus.Approved && d.LastLocationAt>now.AddMinutes(-2) &&
                        (b.Vehicle.Transmission==Enums.TransmissionType.Manual?d.CanDriveManual:d.CanDriveAutomatic)).ToListAsync(stoppingToken);
                    var radius=b.CreatedAt<now.AddMinutes(-2)?10:5;
                    var candidate=drivers.Where(d=>d.CurrentLat.HasValue&&d.CurrentLng.HasValue)
                        .Select(d=>new{Driver=d,Distance=FareService.Haversine(b.PickupLat,b.PickupLng,d.CurrentLat!.Value,d.CurrentLng!.Value)})
                        .Where(x=>x.Distance<=radius).OrderBy(x=>x.Distance).FirstOrDefault();
                    if(candidate!=null && (b.CurrentOfferDriverId==null || b.OfferExpiresAt<now))
                    { b.CurrentOfferDriverId=candidate.Driver.Id;b.OfferExpiresAt=now.AddSeconds(30); }
                }
                await db.SaveChangesAsync(stoppingToken);
            }
            catch(Exception ex){log.LogError(ex,"Dispatch loop error");}
            await Task.Delay(TimeSpan.FromSeconds(5),stoppingToken);
        }
    }
}
