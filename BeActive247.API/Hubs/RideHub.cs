using System.Security.Claims;
using BeActive247.API.Data;
using BeActive247.API.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
namespace BeActive247.API.Hubs;
[Authorize]
public class RideHub(AppDbContext db) : Hub
{
    public override async Task OnConnectedAsync()
    {
        var id=Context.User?.FindFirstValue(ClaimTypes.NameIdentifier);
        var role=Context.User?.FindFirstValue(ClaimTypes.Role);
        if(id is not null)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId,$"user-{id}");
            if(role=="Admin") await Groups.AddToGroupAsync(Context.ConnectionId,"admins");
            if(role=="Driver")
            {
                var driverId=await db.Drivers.Where(d=>d.UserId==Guid.Parse(id)).Select(d=>d.Id).FirstOrDefaultAsync();
                if(driverId != Guid.Empty) await Groups.AddToGroupAsync(Context.ConnectionId,$"driver-{driverId}");
            }
        }
        await base.OnConnectedAsync();
    }
    public async Task JoinBooking(Guid bookingId)
    {
        var userId=Guid.Parse(Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var role=Context.User!.FindFirstValue(ClaimTypes.Role);
        var b=await db.Bookings.FindAsync(bookingId);
        if(b is null || (role=="Customer" && b.CustomerId!=userId) || (role=="Driver" && b.DriverId!=await db.Drivers.Where(d=>d.UserId==userId).Select(d=>d.Id).FirstOrDefaultAsync()))
            throw new HubException("You are not allowed to join this booking.");
        await Groups.AddToGroupAsync(Context.ConnectionId,$"booking-{bookingId}");
    }
    public async Task UpdateDriverLocation(double lat,double lng)
    {
        var userId=Guid.Parse(Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var driver=await db.Drivers.SingleOrDefaultAsync(d=>d.UserId==userId);
        if(driver is null || driver.ApprovalStatus!=DriverApprovalStatus.Approved) throw new HubException("Approved driver account required.");
        driver.CurrentLat=lat;driver.CurrentLng=lng;driver.LastLocationAt=DateTime.UtcNow;
        var active=await db.Bookings.Where(b=>b.DriverId==driver.Id && b.Status==BookingStatus.Started).Select(b=>b.Id).ToListAsync();
        foreach(var bookingId in active)
        {
            db.TripLocations.Add(new Models.TripLocation{BookingId=bookingId,Lat=lat,Lng=lng});
            await Clients.Group($"booking-{bookingId}").SendAsync("DriverLocation",new{lat,lng});
        }
        await db.SaveChangesAsync();
    }
}
