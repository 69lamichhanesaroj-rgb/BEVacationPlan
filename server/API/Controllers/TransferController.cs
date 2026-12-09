using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;
using Service.Security;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TransferController(TransferService service) : ControllerBase
{
    private int ActorId => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
        ? id
        : throw new UnauthorizedAccessException("User ID not found in token.");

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

    [HttpGet("options")]
    public IActionResult Options() =>
        Respond(() => service.GetOptions(ActorId));

    [HttpPost]
    public IActionResult Submit([FromBody] SubmitTransferRequest request) =>
        Respond(() => new { id = service.Submit(ActorId, request.Account, request.SourceExpiresOn, request.Hours, request.Comment) });

    [HttpGet("mine")]
    public IActionResult Mine() =>
        Respond(() => service.GetMine(ActorId));

    [HttpPost("{id:int}/withdraw")]
    public IActionResult Withdraw(int id) =>
        Respond(() =>
        {
            service.Withdraw(ActorId, id);
            return new { status = HolidayRequestStatuses.Withdrawn };
        });
    

    [HttpGet]
    [Authorize(Roles = $"{RoleNames.Accountant},{RoleNames.SystemOwner}")]
    public IActionResult GetAll([FromQuery] string? status) =>
        Respond(() => service.GetAll(status));

    [HttpPost("{id:int}/approve")]
    [Authorize(Roles = RoleNames.Accountant)]
    public IActionResult Approve(int id, [FromBody] ApproveTransferRequest request) =>
        Respond(() =>
        {
            service.Approve(ActorId, id, request.AgreementReference, request.Note);
            return new { status = HolidayRequestStatuses.Approved };
        });

    [HttpPost("{id:int}/reject")]
    [Authorize(Roles = RoleNames.Accountant)]
    public IActionResult Reject(int id, [FromBody] DecideRequest request) =>
        Respond(() =>
        {
            service.Reject(ActorId, id, request.Note);
            return new { status = HolidayRequestStatuses.Rejected };
        });
}