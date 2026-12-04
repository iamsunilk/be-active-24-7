
using System.Security.Claims;
using BeActive247.API.Data;
using BeActive247.API.DTOs;
using BeActive247.API.Enums;
using BeActive247.API.Models;
using BeActive247.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BeActive247.API.Controllers;

[ApiController]
[Authorize(Roles = "Driver")]
[Route("api/driver")]
public class DriverController(
    AppDbContext db,
    IFileStorage storage,
    IFareService fares,
    IPaymentService payments) : ControllerBase
{
    [HttpGet("profile")]
    public async Task<IActionResult> Profile()
    {
        var driver = await DriverAsync();

        return Ok(new
        {
            driver.Id,
            driver.LicenseNumber,
            driver.ExperienceYears,
            driver.CanDriveManual,
            driver.CanDriveAutomatic,
            driver.ApprovalStatus,
            driver.IsOnline,
            driver.RatingAverage,
            driver.TotalRides,
            driver.CurrentLat,
            driver.CurrentLng,
            driver.LastLocationAt
        });
    }

    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile(DriverProfileUpdate request)
    {
        var driver = await DriverAsync();

        if (request.ExperienceYears < 0)
            return BadRequest("Experience years cannot be negative.");

        driver.ExperienceYears = request.ExperienceYears;
        driver.CanDriveManual = request.CanDriveManual;
        driver.CanDriveAutomatic = request.CanDriveAutomatic;

        await db.SaveChangesAsync();

        return NoContent();
    }

    [HttpPost("documents")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> Upload(
        [FromForm] DriverUploadRequest request)
    {
        if (request.File == null || request.File.Length == 0)
            return BadRequest("Please select a file.");

        var driver = await DriverAsync();

        var path = await storage.SaveAsync(driver.Id, request.File);

        db.DriverDocuments.Add(new DriverDocument
        {
            DriverId = driver.Id,
            Type = request.Type,
            FilePath = path
        });

        await db.SaveChangesAsync();

        return Ok(new { path });
    }

    [HttpGet("documents")]
    public async Task<IActionResult> Documents()
    {
        var driver = await DriverAsync();

        return Ok(await db.DriverDocuments
            .Where(x => x.DriverId == driver.Id)
            .ToListAsync());
    }

    [HttpPost("online")]
    public async Task<IActionResult> Online()
    {
        var driver = await DriverAsync();

        if (driver.ApprovalStatus != DriverApprovalStatus.Approved)
            return BadRequest("Your documents must be approved first.");

        driver.IsOnline = true;

        await db.SaveChangesAsync();

        return Ok(new { message = "You are now online." });
    }

    [HttpPost("offline")]
    public async Task<IActionResult> Offline()
    {
        var driver = await DriverAsync();

        driver.IsOnline = false;

        await db.SaveChangesAsync();

        return Ok(new { message = "You are now offline." });
    }

    // DRIVER GPS LOCATION
    [HttpPost("location")]
    public async Task<IActionResult> UpdateLocation(
        [FromBody] DriverLocationRequest request)
    {
        var driver = await DriverAsync();

        if (!double.IsFinite(request.Lat) ||
            !double.IsFinite(request.Lng) ||
            request.Lat < -90 || request.Lat > 90 ||
            request.Lng < -180 || request.Lng > 180)
        {
            return BadRequest("Invalid GPS coordinates.");
        }

        var booking = await db.Bookings.SingleOrDefaultAsync(x =>
            x.Id == request.BookingId &&
            x.DriverId == driver.Id);

        if (booking == null)
            return NotFound("Assigned booking not found.");

        if (booking.Status != BookingStatus.Assigned &&
            booking.Status != BookingStatus.DriverArrived &&
            booking.Status != BookingStatus.Started)
        {
            return BadRequest("Location updates are not allowed for this booking status.");
        }

        var now = DateTime.UtcNow;

        driver.CurrentLat = request.Lat;
        driver.CurrentLng = request.Lng;
        driver.LastLocationAt = now;

        // Save route points only after the trip starts.
        if (booking.Status == BookingStatus.Started)
        {
            db.TripLocations.Add(new TripLocation
            {
                BookingId = booking.Id,
                Lat = request.Lat,
                Lng = request.Lng,
                RecordedAt = now
            });
        }

        await db.SaveChangesAsync();

        return Ok(new
        {
            message = "Location updated successfully.",
            latitude = driver.CurrentLat,
            longitude = driver.CurrentLng,
            recordedAt = now
        });
    }

    [HttpGet("offers")]
    public async Task<IActionResult> Offers()
    {
        var driver = await DriverAsync();

        var offers = await db.Bookings
            .Where(x =>
                x.CurrentOfferDriverId == driver.Id &&
                x.Status == BookingStatus.Searching &&
                x.OfferExpiresAt > DateTime.UtcNow)
            .Select(x => new
            {
                x.Id,
                x.BookingCode,
                x.Status,
                x.PickupAddress,
                x.DropAddress,
                x.EstimatedFare,
                x.ScheduledAt,
                x.OfferExpiresAt
            })
            .ToListAsync();

        return Ok(offers);
    }

    [HttpPost("offers/{bookingId:guid}/accept")]
    public async Task<IActionResult> AcceptOffer(Guid bookingId)
    {
        var driver = await DriverAsync();

        if (!driver.IsOnline ||
            driver.ApprovalStatus != DriverApprovalStatus.Approved)
        {
            return BadRequest("You must be approved and online.");
        }

        var booking = await db.Bookings.SingleOrDefaultAsync(x =>
            x.Id == bookingId &&
            x.CurrentOfferDriverId == driver.Id &&
            x.Status == BookingStatus.Searching &&
            x.OfferExpiresAt > DateTime.UtcNow);

        if (booking == null)
            return BadRequest("Offer is expired or no longer available.");

        booking.DriverId = driver.Id;
        booking.CurrentOfferDriverId = null;
        booking.OfferExpiresAt = null;
        booking.Status = BookingStatus.Assigned;

        booking.StatusHistory.Add(new BookingStatusHistory
        {
            Status = BookingStatus.Assigned,
            ChangedByUserId = Uid()
        });

        await db.SaveChangesAsync();

        return Ok(new
        {
            message = "Booking accepted successfully.",
            booking.Id,
            booking.BookingCode
        });
    }

    [HttpPost("offers/{bookingId:guid}/reject")]
    public async Task<IActionResult> RejectOffer(Guid bookingId)
    {
        var driver = await DriverAsync();

        var booking = await db.Bookings.SingleOrDefaultAsync(x =>
            x.Id == bookingId &&
            x.CurrentOfferDriverId == driver.Id &&
            x.Status == BookingStatus.Searching);

        if (booking == null)
            return BadRequest("Offer is no longer available.");

        booking.CurrentOfferDriverId = null;
        booking.OfferExpiresAt = null;

        await db.SaveChangesAsync();

        return Ok(new { message = "Offer rejected successfully." });
    }

    [HttpGet("bookings/current")]
    public async Task<IActionResult> CurrentBookings()
    {
        var driver = await DriverAsync();

        var bookings = await db.Bookings
            .Where(x =>
                x.DriverId == driver.Id &&
                x.Status != BookingStatus.Completed &&
                x.Status != BookingStatus.CancelledByCustomer &&
                x.Status != BookingStatus.CancelledByDriver &&
                x.Status != BookingStatus.CancelledByAdmin)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        return Ok(bookings);
    }

    [HttpGet("bookings/history")]
    public async Task<IActionResult> History()
    {
        var driver = await DriverAsync();

        var bookings = await db.Bookings
            .Where(x =>
                x.DriverId == driver.Id &&
                x.Status == BookingStatus.Completed)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();

        return Ok(bookings);
    }

    [HttpPost("bookings/{id:guid}/arrived")]
    public async Task<IActionResult> Arrived(Guid id)
    {
        return await ChangeStatus(
            id,
            BookingStatus.Assigned,
            BookingStatus.DriverArrived);
    }

    [HttpPost("bookings/{id:guid}/start")]
    public async Task<IActionResult> Start(
        Guid id,
        [FromBody] StartTripRequest request)
    {
        var driver = await DriverAsync();

        var booking = await db.Bookings.SingleOrDefaultAsync(x =>
            x.Id == id &&
            x.DriverId == driver.Id &&
            x.Status == BookingStatus.DriverArrived);

        if (booking == null)
            return BadRequest("Invalid booking or status.");

        if (booking.TripOtp != request.Otp)
            return BadRequest("Invalid trip OTP.");

        booking.Status = BookingStatus.Started;
        booking.StartedAt = DateTime.UtcNow;

        booking.StatusHistory.Add(new BookingStatusHistory
        {
            Status = BookingStatus.Started,
            ChangedByUserId = Uid()
        });

        await db.SaveChangesAsync();

        return Ok(new { message = "Trip started successfully." });
    }

    [HttpPost("bookings/{id:guid}/complete")]
    public async Task<IActionResult> Complete(Guid id)
    {
        var driver = await DriverAsync();

        var booking = await db.Bookings.SingleOrDefaultAsync(x =>
            x.Id == id &&
            x.DriverId == driver.Id &&
            x.Status == BookingStatus.Started);

        if (booking == null)
            return BadRequest("Invalid booking or status.");

        booking.EndedAt = DateTime.UtcNow;

        var locations = await db.TripLocations
            .Where(x => x.BookingId == booking.Id)
            .OrderBy(x => x.RecordedAt)
            .ToListAsync();

        double distance = 0;

        for (var i = 1; i < locations.Count; i++)
        {
            distance += FareService.Haversine(
                locations[i - 1].Lat,
                locations[i - 1].Lng,
                locations[i].Lat,
                locations[i].Lng);
        }

        booking.ActualDistanceKm = distance;

        // Use the actual fare service method and database pricing rules.
        var result = await fares.FinalizeAsync(booking);

        booking.FinalFare = result.fare;
        booking.CommissionAmount = result.commission;
        booking.DriverEarning = result.earning;
        booking.Status = BookingStatus.Completed;

        booking.StatusHistory.Add(new BookingStatusHistory
        {
            Status = BookingStatus.Completed,
            ChangedByUserId = Uid()
        });

        driver.TotalRides++;

        await db.SaveChangesAsync();

        return Ok(new
        {
            booking.BookingCode,
            booking.FinalFare,
            booking.CommissionAmount,
            booking.DriverEarning,
            ActualDistanceKm = distance
        });
    }

    [HttpPost("bookings/{id:guid}/cash-received")]
    public async Task<IActionResult> CashReceived(Guid id)
    {
        var driver = await DriverAsync();

        await payments.MarkCashReceivedAsync(id, driver.Id);

        return Ok();
    }

    [HttpPost("bookings/{id:guid}/cancel")]
    public async Task<IActionResult> Cancel(Guid id)
    {
        return await ChangeStatus(
            id,
            BookingStatus.Assigned,
            BookingStatus.CancelledByDriver);
    }

    [HttpGet("earnings")]
    public async Task<IActionResult> Earnings()
    {
        var driver = await DriverAsync();

        var bookings = await db.Bookings
            .Where(x =>
                x.DriverId == driver.Id &&
                x.Status == BookingStatus.Completed)
            .ToListAsync();

        return Ok(new
        {
            totalRides = bookings.Count,
            totalFare = bookings.Sum(x => x.FinalFare ?? 0),
            commissionDue = bookings.Sum(x => x.CommissionAmount ?? 0),
            netEarnings = bookings.Sum(x => x.DriverEarning ?? 0)
        });
    }

    private async Task<IActionResult> ChangeStatus(
        Guid id,
        BookingStatus expected,
        BookingStatus next)
    {
        var driver = await DriverAsync();

        var booking = await db.Bookings.SingleOrDefaultAsync(x =>
            x.Id == id &&
            x.DriverId == driver.Id &&
            x.Status == expected);

        if (booking == null)
            return BadRequest("Invalid booking or status.");

        booking.Status = next;

        booking.StatusHistory.Add(new BookingStatusHistory
        {
            Status = next,
            ChangedByUserId = Uid()
        });

        await db.SaveChangesAsync();

        return Ok();
    }

    private Guid Uid()
    {
        return Guid.Parse(
            User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    }

    private Task<Driver> DriverAsync()
    {
        return db.Drivers.SingleAsync(x => x.UserId == Uid());
    }
}

public record DriverProfileUpdate(
    int ExperienceYears,
    bool CanDriveManual,
    bool CanDriveAutomatic);

public record DriverLocationRequest(
    Guid BookingId,
    double Lat,
    double Lng);
