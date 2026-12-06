using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;
using Service.Security;


namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // everyone logged in may read  but only the system owner may change
public class NonWorkingDayController(NonWorkingDayService service) : ControllerBase
{
    private int ActorId => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) // This is the ID of the user making the request, extracted from the JWT token.
        ? id
        : throw new UnauthorizedAccessException("User ID not found in token");
    
    
    // GET api/nonworkingday year=2026
    [HttpGet]
    [ProducesResponseType<List<NonWorkingDayDto>>(200)]
    public IActionResult GetRange([FromQuery(Name = "from")] DateOnly ? fromDate,
                                  [FromQuery(Name = "to")] DateOnly ? toDate)
    {
        var start = fromDate ?? new DateOnly(DateTime.Today.Year, 1, 1);
        var end = toDate ?? new DateOnly(DateTime.Today.Year+1, 12,31);


        try
        {
            return Ok(service.GetRange(start, end));
            
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
    
    [HttpPost("import/{year:int}")]
    [Authorize(Roles = RoleNames.SystemOwner)]
    [ProducesResponseType<List<NonWorkingDayDto>>(200)]
    public async Task<IActionResult> ImportPublicHolidays(int year)
    {
        try
        {
            var holidays = await service.ImportPublicHolidaysAsync(year, ActorId);
            return Ok(holidays);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        
        catch (Exception ex)
        {
            return StatusCode(502, new { message = "The calendar service could not be reached. Try again later." });
        }
    }

    [HttpPost("company")]
    [Authorize(Roles = RoleNames.SystemOwner)]
    [ProducesResponseType<int>(200)]
    public IActionResult AddCompanyDay([FromBody] AddCompanyDayRequest request)
    {
        try
        {
            var id = service.AddCompanyDay(request.Date, request.Name, ActorId);
            return Ok(id);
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
    [HttpDelete("{id:int}")]
    [Authorize(Roles = RoleNames.SystemOwner)]
    public IActionResult RemoveCompanyDay(int id)
    {
        try
        {
            service.RemoveCompanyDay(id);
            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }
}