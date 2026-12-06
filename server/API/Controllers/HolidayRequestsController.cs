using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;
using Service.Security;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] 
public class HolidayRequestController(HolidayRequestService service) : ControllerBase
{
    private int ActorId => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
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

    // EMPLOYEES,a login that has an employee profile

    [HttpPost("preview")]
    [ProducesResponseType<RequestPreviewDto>(200)]
    public IActionResult Preview([FromBody] SubmitHolidayRequest request) =>
        Respond(() => service.Preview(ActorId, request.Account, request.StartDate, request.EndDate));

    [HttpPost]
    public IActionResult Submit([FromBody] SubmitHolidayRequest request) =>
        Respond(() => new { id = service.Submit(ActorId, request.Account, request.StartDate, request.EndDate, request.Comment) });

    [HttpGet("mine")]
    [ProducesResponseType<List<HolidayRequestDto>>(200)]
    public IActionResult Mine() =>
        Respond(() => service.GetMine(ActorId));

    [HttpPost("{id:int}/withdraw")]
    public IActionResult Withdraw(int id) =>
        Respond(() =>
        {
            service.Withdraw(ActorId, id);
            return new { status = HolidayRequestsStatuses.Withdrawn };
        });

    // ACCOUNTANT  and SYSTEM OWNER

    [HttpGet]
    [Authorize(Roles = $"{RoleNames.Accountant},{RoleNames.SystemOwner}")]
    [ProducesResponseType<List<HolidayRequestDto>>(200)]
    public IActionResult GetAll([FromQuery] string? status) =>
        Respond(() => service.GetAll(status));
}