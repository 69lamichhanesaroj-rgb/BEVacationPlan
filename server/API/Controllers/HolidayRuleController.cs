using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;
using Service.Security;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]   // everyone logged in may READ the rules; only the system owner may change them (per method)
public class HolidayRuleController(HolidayRuleService ruleService) : ControllerBase
{
    //who is making the request
    
    private Guid ActorId => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
        ? id // if it worked, give the id, otherwise throw an error
        : throw new UnauthorizedAccessException("User ID not found in token.");

    // Every value that ever existed
    [HttpGet]
    public List<HolidayRuleDto> GetHistory()
    {
        return ruleService.GetHistory();
    }

    // The values in force today, or on ?date=2027-01-01
    [HttpGet("current")]
    public List<HolidayRuleDto> GetCurrent([FromQuery] DateOnly? date)
    {
        return ruleService.GetInForce(date ?? DateOnly.FromDateTime(DateTime.Today));  // use the date if given, otherwise use today
    }

    [HttpGet("presets")]
    public List<string> GetPresets()
    {
        return HolidayRulePresets.All.Keys.ToList();
    }

    [HttpPost]
    [Authorize(Roles = RoleNames.SystemOwner)] //  only the system owner may call this method.
    [ProducesResponseType<Guid>(200)]
    public IActionResult AddRule([FromBody] AddHolidayRuleRequest request) // [FromBody] means the data comes from the JSON body, and ASP.NET fills an AddHolidayRuleRequest object from it
    {
        try
        {
            var id = ruleService.AddRule(request.Key, request.Value, request.EffectiveFrom, ActorId);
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

    [HttpPost("presets/apply")]
    [Authorize(Roles = RoleNames.SystemOwner)]
    [ProducesResponseType<int>(200)]
    public IActionResult ApplyPreset([FromBody] ApplyPresetRequest request)
    {
        try
        {
            var count = ruleService.ApplyPreset(request.PresetName, request.EffectiveFrom, ActorId);
            return Ok(count);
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
}