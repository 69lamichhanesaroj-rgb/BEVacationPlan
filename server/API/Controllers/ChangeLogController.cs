using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Service;
using Service.Security;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = RoleNames.SystemOwner)]
public class ChangeLogController(ChangeLogService service) : ControllerBase
{
    [HttpGet]
    public List<ChangeLogEntryDto> GetAll()
    {
        return service.GetAll();
    }
}
