using System.Security.Claims;
using BeActive247.API.Data;
using BeActive247.API.DTOs;
using BeActive247.API.Enums;
using BeActive247.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
namespace BeActive247.API.Controllers;
[ApiController,Route("api/auth")]
public class AuthController(IAuthService auth,AuthDbContext db):ControllerBase
{
    [AllowAnonymous,HttpPost("register/customer")] public async Task<IActionResult> Customer(RegisterRequest r)=>Ok(await auth.RegisterAsync(r,UserRole.Customer));
    [AllowAnonymous,HttpPost("register/driver")] public async Task<IActionResult> Driver(DriverRegisterRequest r)=>Ok(await auth.RegisterDriverAsync(r));
    [AllowAnonymous,HttpPost("login")] public async Task<IActionResult> Login(LoginRequest r)=>Ok(await auth.LoginAsync(r));
    [Authorize,HttpGet("me")] public async Task<IActionResult> Me(){var id=UserId();var u=await db.Users.Where(x=>x.Id==id).Select(x=>new{id=x.Id,x.FullName,x.Email,x.Phone,role=x.Role.ToString()}).SingleAsync();return Ok(u);}
    [Authorize,HttpPut("fcm-token")] public async Task<IActionResult> Fcm([FromBody] string token){var u=await db.Users.FindAsync(UserId());u!.FcmToken=token;await db.SaveChangesAsync();return NoContent();}
    private Guid UserId()=>Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
}
