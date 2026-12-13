using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;
using Service.Security;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ObstacleController(ObstacleService service) : ControllerBase
{
    private Guid ActorId => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
        ? id
        : throw new UnauthorizedAccessException("User ID not found in token.");

    // Runs a service call and turns its errors into HTTP statuses.
    private IActionResult Respond(Func<object> action)
    {
        try
        {
            return Ok(action());
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    // Employee

    [HttpPost]
    [ProducesResponseType<Guid>(200)]
    public IActionResult Report([FromBody] ReportObstacleRequest request) =>
        Respond(() => service.Report(ActorId, request));

    [HttpGet("mine")]
    [ProducesResponseType<List<ObstacleDto>>(200)]
    public IActionResult Mine() =>
        Respond(() => service.GetMine(ActorId));

    // Accountant and System owner

    [HttpGet]
    [Authorize(Roles = $"{RoleNames.Accountant},{RoleNames.SystemOwner}")]
    public List<ObstacleDto> GetAll()
    {
        return service.GetAll();
    }

    [HttpPost("{id:guid}/approve")]
    [Authorize(Roles = RoleNames.Accountant)]
    [ProducesResponseType<StatusDto>(200)]
    public IActionResult Approve(Guid id, [FromBody] DecideRequest? request) =>
        Respond(() =>
        {
            service.Approve(ActorId, id, request?.Note);
            return new StatusDto(HolidayRequestStatuses.Approved);
        });

    [HttpPost("{id:guid}/reject")]
    [Authorize(Roles = RoleNames.Accountant)]
    [ProducesResponseType<StatusDto>(200)]
    public IActionResult Reject(Guid id, [FromBody] DecideRequest request) =>
        Respond(() =>
        {
            service.Reject(ActorId, id, request.Note);
            return new StatusDto(HolidayRequestStatuses.Rejected);
        });
}
