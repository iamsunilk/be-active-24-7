using BeActive247.API.Data;
using BeActive247.API.DTOs;
using BeActive247.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BeActive247.API.Controllers;

/// <summary>Administrative endpoints for viewing and maintaining user-role assignments.</summary>
[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/roles")]
public sealed class RoleManagementController(AuthDbContext authDb) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAssignments(CancellationToken cancellationToken)
    {
        var assignments = await authDb.UserRoles
            .AsNoTracking()
            .Join(authDb.Users.AsNoTracking(),
                assignment => assignment.UserId,
                user => user.Id,
                (assignment, user) => new
                {
                    UserId = user.Id,
                    user.FullName,
                    user.Email,
                    Role = assignment.Role.ToString(),
                    assignment.AssignedAt,
                    assignment.AssignedByUserId
                })
            .OrderBy(x => x.FullName)
            .ToListAsync(cancellationToken);

        return Ok(assignments);
    }

    [HttpPut("{userId:guid}")]
    public async Task<IActionResult> UpdateRole(
        Guid userId,
        RoleUpdateRequest request,
        CancellationToken cancellationToken)
    {
        if (!Enum.IsDefined(request.Role))
            return BadRequest("The requested role is not supported.");

        var user = await authDb.Users.SingleOrDefaultAsync(
            x => x.Id == userId, cancellationToken);

        if (user is null)
            return NotFound("User not found.");

        if (user.Role == BeActive247.API.Enums.UserRole.Admin &&
            request.Role != BeActive247.API.Enums.UserRole.Admin)
        {
            var adminCount = await authDb.Users.CountAsync(
                x => x.Role == BeActive247.API.Enums.UserRole.Admin,
                cancellationToken);

            if (adminCount <= 1)
                return BadRequest("The last administrator cannot be demoted.");
        }

        user.Role = request.Role;

        var assignment = await authDb.UserRoles.SingleOrDefaultAsync(
            x => x.UserId == userId, cancellationToken);

        if (assignment is null)
        {
            assignment = new UserRoleAssignment { UserId = userId };
            authDb.UserRoles.Add(assignment);
        }

        assignment.Role = request.Role;
        assignment.AssignedAt = DateTime.UtcNow;
        assignment.AssignedByUserId = Guid.TryParse(
            User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value,
            out var adminId) ? adminId : null;

        await authDb.SaveChangesAsync(cancellationToken);
        return NoContent();
    }
}
