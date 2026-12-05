
using BeActive247.API.Data;
using BeActive247.API.DTOs;
using BeActive247.API.Enums;
using BeActive247.API.Hubs;
using BeActive247.API.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace BeActive247.API.Services;

public class BookingService(
    AppDbContext db,
    IFareService fares,
    IHubContext<RideHub> hub,
    ILogger<BookingService> logger
) : IBookingService
{
    public async Task<Booking> CreateAsync(Guid userId, CreateBookingRequest r)
    {
        var vehicle = await db.Vehicles.SingleOrDefaultAsync(
            x => x.Id == r.VehicleId && x.CustomerId == userId
        ) ?? throw new KeyNotFoundException("Vehicle not found.");

        var estimate = await fares.EstimateAsync(
            new EstimateRequest(
                r.Type,
                r.PickupLat,
                r.PickupLng,
                r.DropLat,
                r.DropAddress,
                r.DropLng,
                r.BookedHours,
                r.BookedDays,
                r.ScheduledAt
            )
        );

        var booking = new Booking
        {
            BookingCode = "BA" + DateTime.UtcNow.ToString("yyMMdd")
                + Random.Shared.Next(1000, 9999),

            CustomerId = userId,
            VehicleId = vehicle.Id,
            Type = r.Type,
            Status = BookingStatus.Searching,

            PickupAddress = r.PickupAddress,
            PickupLat = r.PickupLat,
            PickupLng = r.PickupLng,

            DropAddress = r.DropAddress,
            DropLat = r.DropLat,
            DropLng = r.DropLng,

            ScheduledAt = r.ScheduledAt,
            IsScheduled = r.ScheduledAt > DateTime.UtcNow.AddMinutes(5),

            BookedHours = r.BookedHours,
            BookedDays = r.BookedDays,

            EstimatedDistanceKm = estimate.DistanceKm,
            EstimatedFare = estimate.EstimatedFare,
            TripOtp = Random.Shared.Next(1000, 9999).ToString()
        };

        booking.StatusHistory.Add(
            new BookingStatusHistory
            {
                Status = BookingStatus.Searching,
                ChangedByUserId = userId,
                Note = "Booking created"
            }
        );

        db.Bookings.Add(booking);
        await db.SaveChangesAsync();

        // Notify connected admins after the booking is saved.
        try
        {
            await hub.Clients.Group("admins").SendAsync(
                "NewBooking",
                new
                {
                    id = booking.Id,
                    bookingId = booking.Id,
                    bookingCode = booking.BookingCode,
                    customerId = booking.CustomerId,
                    pickupAddress = booking.PickupAddress,
                    dropAddress = booking.DropAddress,
                    status = booking.Status.ToString(),
                    estimatedFare = booking.EstimatedFare,
                    scheduledAt = booking.ScheduledAt
                }
            );
        }
        catch (Exception ex)
        {
            // Do not fail an already-saved booking if notification delivery fails.
            logger.LogError(
                ex,
                "Failed to send SignalR notification for booking {BookingId}",
                booking.Id
            );
        }

        return booking;
    }

    public async Task CancelAsync(
        Guid id,
        Guid userId,
        UserRole role,
        string? reason
    )
    {
        var b = await db.Bookings.SingleOrDefaultAsync(x => x.Id == id)
            ?? throw new KeyNotFoundException("Booking not found.");

        if (role == UserRole.Customer && b.CustomerId != userId)
            throw new UnauthorizedAccessException();

        if (b.Status is BookingStatus.Started or BookingStatus.Completed)
            throw new InvalidOperationException(
                "This booking cannot be cancelled now."
            );

        b.Status = role switch
        {
            UserRole.Admin => BookingStatus.CancelledByAdmin,
            UserRole.Driver => BookingStatus.CancelledByDriver,
            _ => BookingStatus.CancelledByCustomer
        };

        b.CancelReason = reason;

        b.StatusHistory.Add(
            new BookingStatusHistory
            {
                Status = b.Status,
                ChangedByUserId = userId,
                Note = reason
            }
        );

        await db.SaveChangesAsync();
    }
}
