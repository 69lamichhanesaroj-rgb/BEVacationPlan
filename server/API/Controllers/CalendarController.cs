using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CalendarController(CalendarService service) : ControllerBase
{
    // GET /api/calendar, default is this month and the next)
    [HttpGet]
    [ProducesResponseType<CalendarDto>(200)]
    public IActionResult Get([FromQuery(Name = "from")] DateOnly? fromDate, [FromQuery(Name = "to")] DateOnly? toDate)
    {
        var today = DateOnly.FromDateTime(DateTime.Today);
        var start = fromDate ?? new DateOnly(today.Year, today.Month, 1);
        var end = toDate ?? start.AddMonths(2).AddDays(-1);

        try
        {
            return Ok(service.Get(start, end));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}