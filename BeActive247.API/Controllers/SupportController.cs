using System.Security.Claims;
using BeActive247.API.Data;
using BeActive247.API.DTOs;
using BeActive247.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
namespace BeActive247.API.Controllers;
[ApiController,Authorize,Route("api/support")]
public class SupportController(AppDbContext db):ControllerBase
{
    [HttpPost] public async Task<IActionResult> Create(SupportRequest r){var id=Uid();db.SupportTickets.Add(new SupportTicket{UserId=id,BookingId=r.BookingId,Subject=r.Subject,Message=r.Message});await db.SaveChangesAsync();return Ok();}
    [HttpGet("my")] public async Task<IActionResult> Mine()=>Ok(await db.SupportTickets.Where(x=>x.UserId==Uid()).OrderByDescending(x=>x.CreatedAt).ToListAsync());
    private Guid Uid()=>Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
