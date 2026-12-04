
using System.Security.Claims;
using BeActive247.API.Data;
using BeActive247.API.DTOs;
using BeActive247.API.Enums;
using BeActive247.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BeActive247.API.Controllers;

[ApiController, Authorize(Roles = "Customer"), Route("api/bookings")]
public class BookingsController(
    AppDbContext db,
    IFareService fare,
    IBookingService bookings) : ControllerBase
{
    [HttpPost("estimate")]
    public async Task<IActionResult> Estimate(EstimateRequest r)
        => Ok(await fare.EstimateAsync(r));

    [HttpPost]
    public async Task<IActionResult> Create(CreateBookingRequest r)
    {
        var b = await bookings.CreateAsync(Uid(), r);
        return Ok(ToDto(b));
    }

    [HttpGet("my")]
    public async Task<IActionResult> Mine(int page = 1, int pageSize = 20)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var data = await db.Bookings
            .Where(x => x.CustomerId == Uid())
            .OrderByDescending(x => x.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return Ok(data.Select(ToDto));
    }

    // Customer live driver tracking
    [HttpGet("{id:guid}/tracking")]
    public async Task<IActionResult> Tracking(Guid id)
    {
        var customerId = Uid();

        var booking = await db.Bookings
            .Include(x => x.Driver)
            .SingleOrDefaultAsync(x =>
                x.Id == id && x.CustomerId == customerId);

        if (booking == null)
            return NotFound("Booking not found.");

        if (booking.DriverId == null || booking.Driver == null)
        {
            return Ok(new
            {
                booking.Id,
                booking.BookingCode,
                Status = booking.Status.ToString(),
                DriverAssigned = false,
                Driver = (object?)null
            });
        }

        // Prefer the latest location recorded for this booking.
        var latestLocation = await db.TripLocations
            .Where(x => x.BookingId == booking.Id)
            .OrderByDescending(x => x.RecordedAt)
            .FirstOrDefaultAsync();

        var driver = booking.Driver;

        return Ok(new
        {
            booking.Id,
            booking.BookingCode,
            Status = booking.Status.ToString(),
            DriverAssigned = true,
            Driver = new
            {
                driver.Id,
                driver.RatingAverage,
                driver.TotalRides,
                Latitude = latestLocation?.Lat ?? driver.CurrentLat,
                Longitude = latestLocation?.Lng ?? driver.CurrentLng,
                LastLocationAt = latestLocation?.RecordedAt ?? driver.LastLocationAt
            },
            booking.PickupAddress,
            booking.DropAddress
        });
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id)
    {
        var b = await db.Bookings
            .SingleOrDefaultAsync(x => x.Id == id && x.CustomerId == Uid());

        return b is null ? NotFound() : Ok(ToDto(b));
    }

    [HttpPost("{id:guid}/cancel")]
    public async Task<IActionResult> Cancel(Guid id, [FromBody] string? reason)
    {
        await bookings.CancelAsync(id, Uid(), UserRole.Customer, reason);
        return NoContent();
    }

    [HttpPost("{id:guid}/rate")]
    public async Task<IActionResult> Rate(Guid id, RatingRequest r)
    {
        if (r.Stars < 1 || r.Stars > 5)
            return BadRequest("Stars must be 1 to 5.");

        var b = await db.Bookings.SingleOrDefaultAsync(x =>
            x.Id == id &&
            x.CustomerId == Uid() &&
            x.Status == BookingStatus.Completed);

        if (b is null || b.DriverId is null)
            return NotFound();

        if (await db.Ratings.AnyAsync(x =>
            x.BookingId == id && x.FromUserId == Uid()))
            return BadRequest("Already rated.");

        db.Ratings.Add(new Models.Rating
        {
            BookingId = id,
            FromUserId = Uid(),
            ToUserId = b.DriverId.Value,
            Stars = r.Stars,
            Comment = r.Comment
        });

        await db.SaveChangesAsync();
        return Ok();
    }

    private Guid Uid()
        => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static BookingResponse ToDto(Models.Booking b)
        => new(
            b.Id,
            b.BookingCode,
            b.Status,
            b.Type,
            b.EstimatedFare,
            b.FinalFare,
            b.PickupAddress,
            b.DropAddress,
            b.ScheduledAt,
            b.TripOtp
        );
}
