using BeActive247.API.Data;
using BeActive247.API.DTOs;
using BeActive247.API.Enums;
using BeActive247.API.Models;
using Microsoft.EntityFrameworkCore;
namespace BeActive247.API.Services;
public class FareService(AppDbContext db) : IFareService
{
    public async Task<FareEstimate> EstimateAsync(EstimateRequest r)
    {
        var rule=await db.PricingRules.SingleAsync(x=>x.Type==r.Type && x.IsActive);
        var distance=r.DropLat.HasValue ? Haversine(r.PickupLat,r.PickupLng,r.DropLat.Value,r.DropLng??r.PickupLng)*1.3 : 0;
        decimal baseFare=r.Type switch
        {
            BookingType.Hourly or BookingType.RoundTrip => rule.BaseFare+rule.PerHourRate*Math.Max(r.BookedHours??0,rule.MinHours),
            BookingType.OneWayDrop => rule.BaseFare+rule.PerKmRate*(decimal)distance,
            BookingType.Outstation or BookingType.Daily => rule.OutstationDailyAllowance*Math.Max(r.BookedDays??1,1),
            _ => rule.BaseFare
        };
        var night=r.ScheduledAt.Hour>=22 || r.ScheduledAt.Hour<6 ? baseFare*rule.NightChargePercent/100m : 0m;
        var fare=Math.Round(baseFare+night,2);
        var commission=Math.Round(fare*rule.CommissionPercent/100m,2);
        return new FareEstimate(Math.Round(distance,2),baseFare,night,fare,commission,fare-commission);
    }
    public async Task<(decimal fare,decimal commission,decimal earning)> FinalizeAsync(Booking b)
    {
        var rule=await db.PricingRules.SingleAsync(x=>x.Type==b.Type && x.IsActive);
        var duration=b.StartedAt.HasValue && b.EndedAt.HasValue ? b.EndedAt.Value-b.StartedAt.Value : TimeSpan.Zero;
        var extraHours=Math.Max(0,(int)Math.Ceiling(Math.Max(0,duration.TotalMinutes-15)/60.0)-Math.Max(b.BookedHours??0,rule.MinHours));
        decimal fare=b.Type switch {
            BookingType.OneWayDrop => rule.BaseFare+rule.PerKmRate*(decimal)(b.ActualDistanceKm??b.EstimatedDistanceKm),
            BookingType.Hourly or BookingType.RoundTrip => rule.BaseFare+rule.PerHourRate*Math.Max(b.BookedHours??0,rule.MinHours)+rule.ExtraHourRate*extraHours,
            BookingType.Outstation or BookingType.Daily => rule.OutstationDailyAllowance*Math.Max(b.BookedDays??1,1)+rule.ExtraHourRate*extraHours,
            _=>b.EstimatedFare
        };
        if(b.ScheduledAt.Hour>=22 || b.ScheduledAt.Hour<6) fare+=fare*rule.NightChargePercent/100m;
        fare=Math.Round(fare,2); var commission=Math.Round(fare*rule.CommissionPercent/100m,2);
        return (fare,commission,fare-commission);
    }
    public static double Haversine(double lat1,double lon1,double lat2,double lon2)
    {
        const double R=6371; double dLat=ToRad(lat2-lat1),dLon=ToRad(lon2-lon1);
        var a=Math.Sin(dLat/2)*Math.Sin(dLat/2)+Math.Cos(ToRad(lat1))*Math.Cos(ToRad(lat2))*Math.Sin(dLon/2)*Math.Sin(dLon/2);
        return R*2*Math.Atan2(Math.Sqrt(a),Math.Sqrt(1-a));
    }
    private static double ToRad(double v)=>v*Math.PI/180;
}
