using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using BeActive247.API.Data;
using BeActive247.API.DTOs;
using BeActive247.API.Enums;
using BeActive247.API.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
namespace BeActive247.API.Services;
public class AuthService(AuthDbContext db,AppDbContext appDb,IConfiguration config) : IAuthService
{
    public Task<AuthResponse> RegisterAsync(RegisterRequest r,UserRole role) =>
        CreateUserAsync(r.FullName,r.Email,r.Phone,r.Password,role,null);
    public Task<AuthResponse> RegisterDriverAsync(DriverRegisterRequest r) =>
        CreateUserAsync(r.FullName,r.Email,r.Phone,r.Password,UserRole.Driver,r);
    private async Task<AuthResponse> CreateUserAsync(string name,string email,string phone,string password,UserRole role,DriverRegisterRequest? d)
    {
        if(role==UserRole.Admin) throw new InvalidOperationException("Admin accounts cannot be registered.");
        email=email.Trim().ToLowerInvariant();
        if(await db.Users.AnyAsync(x=>x.Email==email)) throw new InvalidOperationException("Email is already registered.");
        var user=new AppUser { FullName=name,Email=email,Phone=phone,PasswordHash=BCrypt.Net.BCrypt.HashPassword(password),Role=role };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        db.UserRoles.Add(new UserRoleAssignment { UserId = user.Id, Role = role });
        await db.SaveChangesAsync();
        if(d is not null)
        {
            try
            {
                appDb.Drivers.Add(new Driver { UserId=user.Id,LicenseNumber=d.LicenseNumber,ExperienceYears=d.ExperienceYears,CanDriveManual=d.CanDriveManual,CanDriveAutomatic=d.CanDriveAutomatic });
                await appDb.SaveChangesAsync();
            }
            catch
            {
                // The two databases are separate, so undo the login account if the driver profile fails.
                db.UserRoles.RemoveRange(db.UserRoles.Where(x => x.UserId == user.Id));
                db.Users.Remove(user);
                await db.SaveChangesAsync();
                throw;
            }
        }
        return Token(user);
    }
    public async Task<AuthResponse> LoginAsync(LoginRequest r)
    {
        var user=await db.Users.SingleOrDefaultAsync(x=>x.Email==r.Email.ToLower());
        if(user is null || !user.IsActive || !BCrypt.Net.BCrypt.Verify(r.Password,user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid email or password.");
        return Token(user);
    }
    private AuthResponse Token(AppUser user)
    {
        var key=config["Jwt:Key"] ?? "DEV_ONLY_CHANGE_THIS_KEY_TO_AT_LEAST_32_CHARS";
        var claims=new[]{new Claim(ClaimTypes.NameIdentifier,user.Id.ToString()),new Claim(ClaimTypes.Name,user.FullName),new Claim(ClaimTypes.Role,user.Role.ToString()),new Claim(JwtRegisteredClaimNames.Email,user.Email)};
        var creds=new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),SecurityAlgorithms.HmacSha256);
        var token=new JwtSecurityToken(config["Jwt:Issuer"]??"BeActive247",config["Jwt:Audience"]??"BeActive247Clients",claims,expires:DateTime.UtcNow.AddDays(7),signingCredentials:creds);
        return new AuthResponse(new JwtSecurityTokenHandler().WriteToken(token),user.Id,user.FullName,user.Email,user.Role.ToString());
    }
}
