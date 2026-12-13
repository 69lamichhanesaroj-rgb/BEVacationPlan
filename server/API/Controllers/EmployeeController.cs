using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;
using System.Security;
using System.Security.Claims;
using Infra.Entities;
using Service.Security;


namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class EmployeeController(EmployeeService employeeService) : ControllerBase
{
    private Guid ActorId => Guid.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
        ? id
        : throw new UnauthorizedAccessException("User ID not found in token.");

    [HttpGet]
    [Authorize(Roles = $"{RoleNames.SystemOwner},{RoleNames.Accountant}")]
    public List<EmployeeDto> GetEmployees()
    {
        return employeeService.GetEmployees();
    }

    [HttpPost]
    [Authorize(Roles = RoleNames.SystemOwner)]
    [ProducesResponseType<Guid>(200)]
    public IActionResult CreateEmployee([FromBody] CreateEmployeeRequest request)
    {
        try
        {
            var id = employeeService.CreateEmployee(request, ActorId);
            return Ok(id);
        }
        catch (ArgumentException ex)
        {
            return BadRequest( new {message = ex.Message});
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
    
    [HttpPost("{id:guid}/deactivate")]
    [Authorize(Roles = RoleNames.SystemOwner)]
    public IActionResult Deactivate(Guid id, [FromBody] DeactivateEmployeeRequest request)
    {
        try
        {
            employeeService.DeactivateEmployee(id, request.EndDate, ActorId);
            return NoContent();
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

    [HttpPut("{id:guid}")]
    [Authorize(Roles = RoleNames.SystemOwner)]
    public IActionResult UpdateEmployee(Guid id, [FromBody] UpdateEmployeeRequest request)
    {
        try
        {
            employeeService.UpdateEmployee(id, request, ActorId);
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

    // All schedule versions of all employees (the full history)
    [HttpGet("schedules")]
    [Authorize(Roles = RoleNames.SystemOwner)]
    public List<WorkScheduleDto> GetSchedules()
    {
        return employeeService.GetSchedules();
    }

    [HttpPost("{id:guid}/schedules")]
    [Authorize(Roles = RoleNames.SystemOwner)]
    public IActionResult AddSchedule(Guid id, [FromBody] AddScheduleRequest request)
    {
        try
        {
            employeeService.AddSchedule(id, request, ActorId);
            return NoContent();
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
}