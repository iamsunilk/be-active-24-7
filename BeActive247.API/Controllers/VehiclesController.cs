using System.Security.Claims;
using BeActive247.API.Data;
using BeActive247.API.DTOs;
using BeActive247.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
namespace BeActive247.API.Controllers;
[ApiController,Authorize(Roles="Customer"),Route("api/vehicles")]
public class VehiclesController(AppDbContext db):ControllerBase
{
    [HttpGet] public async Task<IActionResult> List()=>Ok(await db.Vehicles.Where(x=>x.CustomerId==Uid()).ToListAsync());
    [HttpPost] public async Task<IActionResult> Create(VehicleRequest r){var v=new Vehicle{CustomerId=Uid(),Brand=r.Brand,Model=r.Model,PlateNumber=r.PlateNumber.ToUpper(),Transmission=r.Transmission,IsDefault=r.IsDefault};db.Vehicles.Add(v);await db.SaveChangesAsync();return CreatedAtAction(nameof(List),new{id=v.Id},v);}
    [HttpPut("{id:guid}")] public async Task<IActionResult> Update(Guid id,VehicleRequest r){var v=await db.Vehicles.SingleOrDefaultAsync(x=>x.Id==id&&x.CustomerId==Uid());if(v is null)return NotFound();v.Brand=r.Brand;v.Model=r.Model;v.PlateNumber=r.PlateNumber.ToUpper();v.Transmission=r.Transmission;v.IsDefault=r.IsDefault;await db.SaveChangesAsync();return NoContent();}
    [HttpDelete("{id:guid}")] public async Task<IActionResult> Delete(Guid id){var v=await db.Vehicles.SingleOrDefaultAsync(x=>x.Id==id&&x.CustomerId==Uid());if(v is null)return NotFound();db.Remove(v);await db.SaveChangesAsync();return NoContent();}
    private Guid Uid()=>Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
