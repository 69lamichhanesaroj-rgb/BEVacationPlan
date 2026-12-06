using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;
using Service.Security;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class LedgerController(LedgerService ledger): ControllerBase
{
    private int ActorId => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) // This is the ID of the user making the request, extracted from the JWT token.
        ? id
        : throw new UnauthorizedAccessException("User ID not found in token.");
    
    private static DateOnly Today => DateOnly.FromDateTime(DateTime.Today);
    
    //Runs a service method and returns the result, or an error response if an exception is thrown.
    // This is a helper method to reduce code duplication in the controller methods.
    // It takes a Func<object> as a parameter, which is a delegate that represents a method that returns an object.
    // The method is executed inside a try-catch block, and if it succeeds, the result is returned as an Ok response.
    // If an exception is thrown, it is caught and an appropriate error response is returned.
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
    }
    
    // My Ledger : any logged in user can see their own ledger entries.
    [HttpGet("me/balance")]
    [ProducesResponseType<BalanceDto>(200)]
    public IActionResult MyBalance([FromQuery]DateOnly? date) =>
        Respond(() => ledger.GetBalance(ledger.GetEmployeeIdForUser(ActorId), date ?? Today));
    
    [HttpGet("me/entries")]
    [ProducesResponseType<List<LedgerEntryDto>>(200)]
    public IActionResult MyEntries() =>
        Respond(() => ledger.GetEntries(ledger.GetEmployeeIdForUser(ActorId)));
    
    // Admin Ledger : only system owners and accountants can see any employee's ledger entries.
    [HttpGet("{employeeId:int}/balance")]
    [Authorize(Roles = $"{RoleNames.SystemOwner},{RoleNames.Accountant}")]
    [ProducesResponseType<BalanceDto>(200)]
    public IActionResult EmployeeBalance(int employeeId, [FromQuery]DateOnly? date) =>
        Respond(() => ledger.GetBalance(employeeId, date ?? Today));
    
    [HttpGet("{employeeId:int}/entries")]
    [Authorize(Roles = $"{RoleNames.SystemOwner},{RoleNames.Accountant}")]
    [ProducesResponseType<List<LedgerEntryDto>>(200)]
    public IActionResult EmployeeEntries(int employeeId) =>
        Respond(() => ledger.GetEntries(employeeId));
    
}