using BeActive247.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
namespace BeActive247.API.Controllers;
[ApiController,AllowAnonymous,Route("api/geo")]
public class GeoController(IGeoService geo):ControllerBase
{
    [HttpGet("search")] public Task<object> Search([FromQuery]string q,CancellationToken ct)=>geo.SearchAsync(q,ct);
    [HttpGet("reverse")] public Task<object> Reverse([FromQuery]double lat,[FromQuery]double lng,CancellationToken ct)=>geo.ReverseAsync(lat,lng,ct);
}
