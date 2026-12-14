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
    private Guid ActorId => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) // This is the ID of the user making the request, extracted from the JWT token.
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
    [HttpGet("{employeeId:guid}/balance")]
    [Authorize(Roles = $"{RoleNames.SystemOwner},{RoleNames.Accountant}")]
    [ProducesResponseType<BalanceDto>(200)]
    public IActionResult EmployeeBalance(Guid employeeId, [FromQuery]DateOnly? date) =>
        Respond(() => ledger.GetBalance(employeeId, date ?? Today));
    
    [HttpGet("{employeeId:guid}/entries")]
    [Authorize(Roles = $"{RoleNames.SystemOwner},{RoleNames.Accountant}")]
    [ProducesResponseType<List<LedgerEntryDto>>(200)]
    public IActionResult EmployeeEntries(Guid employeeId) =>
        Respond(() => ledger.GetEntries(employeeId));
    
    [HttpGet("me/expiry")]
    [ProducesResponseType<List<ExpiryFlagDto>>(200)]
    public IActionResult MyExpiry() =>
        Respond(() => ledger.GetExpiryFlags(ledger.GetEmployeeIdForUser(ActorId)));

    [HttpGet("employee/{employeeId:guid}/expiry")]
    [Authorize(Roles = $"{RoleNames.Accountant},{RoleNames.SystemOwner}")]
    [ProducesResponseType<List<ExpiryFlagDto>>(200)]
    public IActionResult EmployeeExpiry(Guid employeeId) =>
        Respond(() => ledger.GetExpiryFlags(employeeId));

// Everything that expires within the next N days, for all current employees (default 120)
    [HttpGet("expiry")]
    [Authorize(Roles = $"{RoleNames.Accountant},{RoleNames.SystemOwner}")]
    [ProducesResponseType<List<ExpiryFlagDto>>(200)]
    public IActionResult CompanyExpiry([FromQuery] int? withinDays) =>
        Respond(() => ledger.GetCompanyExpiry(withinDays ?? 120));

// Hours paid out or sent to the holiday fund in a period: the handover to payroll
    [HttpGet("settlements")]
    [Authorize(Roles = $"{RoleNames.Accountant},{RoleNames.SystemOwner}")]
    [ProducesResponseType<List<SettlementDto>>(200)]
    public IActionResult Settlements([FromQuery(Name = "from")] DateOnly? fromDate, [FromQuery(Name = "to")] DateOnly? toDate) =>
        Respond(() => ledger.GetSettlements(fromDate ?? new DateOnly(Today.Year, 1, 1), toDate ?? Today));
}