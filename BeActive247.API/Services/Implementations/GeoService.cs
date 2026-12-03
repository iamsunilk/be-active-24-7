using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
namespace BeActive247.API.Services;
public class NominatimGeoService(HttpClient http,IMemoryCache cache,IConfiguration config) : IGeoService
{
    private static readonly SemaphoreSlim RateGate=new(1,1);
    public async Task<object> SearchAsync(string q,CancellationToken ct)
    {
        var key="geo-search:"+q.Trim().ToLowerInvariant();
        if(cache.TryGetValue(key,out object? cached) && cached!=null) return cached;
        await RateGate.WaitAsync(ct);
        try
        {
            var url="https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=8&q="+Uri.EscapeDataString(q);
            using var response=await http.GetAsync(url,ct); response.EnsureSuccessStatusCode();
            var result=await response.Content.ReadFromJsonAsync<JsonElement>(cancellationToken:ct);
            cache.Set(key,(object)result,TimeSpan.FromHours(24)); return result;
        }
        finally { RateGate.Release(); }
    }
    public async Task<object> ReverseAsync(double lat,double lng,CancellationToken ct)
    {
        var key=$"geo-reverse:{lat:F5}:{lng:F5}";
        if(cache.TryGetValue(key,out object? cached)&&cached!=null)return cached;
        await RateGate.WaitAsync(ct);
        try
        {
            var url=$"https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat={lat}&lon={lng}";
            using var response=await http.GetAsync(url,ct);response.EnsureSuccessStatusCode();
            var result=await response.Content.ReadFromJsonAsync<JsonElement>(cancellationToken:ct);
            cache.Set(key,(object)result,TimeSpan.FromHours(24));return result;
        }
        finally{RateGate.Release();}
    }
}
