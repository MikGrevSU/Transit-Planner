using Microsoft.AspNetCore.Mvc;
using TransitPlanner.API.DTOs;

namespace TransitPlanner.API.Controllers;

[ApiController]
[Route("api/health")]
public class HealthController : ControllerBase
{
    [HttpGet]
    [EndpointSummary("Проверить доступность API без обращения к базе данных")]
    public HealthResponse Get() => new("ok");
}
