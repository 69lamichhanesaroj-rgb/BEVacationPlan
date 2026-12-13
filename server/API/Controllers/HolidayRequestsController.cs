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
    [ProducesResponseType<int>(200)]
    public IActionResult Submit([FromBody] SubmitHolidayRequest request) =>
        Respond(() => service.Submit(ActorId, request.Account, request.StartDate, request.EndDate, request.Comment));

    [HttpGet("mine")]
    [ProducesResponseType<List<HolidayRequestDto>>(200)]
    public IActionResult Mine() =>
        Respond(() => service.GetMine(ActorId));

    [HttpPost("{id:int}/withdraw")]
    [ProducesResponseType<StatusDto>(200)]
    public IActionResult Withdraw(int id) =>
        Respond(() =>
        {
            service.Withdraw(ActorId, id);
            return new StatusDto(HolidayRequestStatuses.Withdrawn);
        });

    // ACCOUNTANT  and SYSTEM OWNER

    [HttpGet]
    [Authorize(Roles = $"{RoleNames.Accountant},{RoleNames.SystemOwner}")]
    [ProducesResponseType<List<HolidayRequestDto>>(200)]
    public IActionResult GetAll([FromQuery] string? status) =>
        Respond(() => service.GetAll(status));
    
    [HttpPost("{id:int}/approve")]
    [Authorize(Roles = RoleNames.Accountant)]
    [ProducesResponseType<StatusDto>(200)]
    public IActionResult Approve(int id, [FromBody] DecideRequest? request) =>
        Respond(() =>
        {
            service.Approve(ActorId, id, request?.Note);
            return new StatusDto(HolidayRequestStatuses.Approved);
        });

    [HttpPost("{id:int}/reject")]
    [Authorize(Roles = RoleNames.Accountant)]
    [ProducesResponseType<StatusDto>(200)]
    public IActionResult Reject(int id, [FromBody] DecideRequest request) =>
        Respond(() =>
        {
            service.Reject(ActorId, id, request.Note);
            return new StatusDto(HolidayRequestStatuses.Rejected);
        });
    
    
    [HttpPost("{id:int}/cancel-request")]
    [ProducesResponseType<StatusDto>(200)]
    public IActionResult RequestCancellation(int id, [FromBody] CancellationReasonRequest request) =>
        Respond(() =>
        {
            service.RequestCancellation(ActorId, id, request.Reason);
            return new StatusDto(HolidayRequestStatuses.CancellationRequested);
        });

    [HttpPost("{id:int}/approve-cancellation")]
    [Authorize(Roles = RoleNames.Accountant)]
    [ProducesResponseType<StatusDto>(200)]
    public IActionResult ApproveCancellation(int id, [FromBody] DecideRequest? request) =>
        Respond(() =>
        {
            service.ApproveCancellation(ActorId, id, request?.Note);
            return new StatusDto(HolidayRequestStatuses.Cancelled);
        });

    [HttpPost("{id:int}/deny-cancellation")]
    [Authorize(Roles = RoleNames.Accountant)]
    [ProducesResponseType<StatusDto>(200)]
    public IActionResult DenyCancellation(int id, [FromBody] DecideRequest request) =>
        Respond(() =>
        {
            service.DenyCancellation(ActorId, id, request.Note);
            return new StatusDto(HolidayRequestStatuses.Approved);
        });

    [HttpGet("{id:int}/events")]
    [ProducesResponseType<List<RequestEventDto>>(200)]
    public IActionResult Events(int id)
    {
        var seeAll = User.IsInRole(RoleNames.Accountant) || User.IsInRole(RoleNames.SystemOwner);
        return Respond(() => service.GetEvents(ActorId, seeAll, id));
    }
    
    
    
    [HttpGet("outlook")]
    [ProducesResponseType<OutlookDto>(200)]
    public IActionResult Outlook([FromQuery] string account, [FromQuery] DateOnly? start) =>
        start is null
            ? BadRequest(new { message = "start is required, for example start=2027-02-01." })
            : Respond(() => service.OutLook(ActorId, account, start.Value));
}