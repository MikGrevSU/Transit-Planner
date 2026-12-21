using TransitPlanner.API.DTOs.Schedules;

namespace TransitPlanner.API.Interfaces.Services;

public interface IScheduleService
{
    Task<List<ScheduleDto>> ListAsync(int? routeId, CancellationToken ct);
    Task<List<ScheduleDto>> ListByRouteAsync(int id, CancellationToken ct);
    Task<ScheduleDto> GetAsync(int id, CancellationToken ct);
    Task<ScheduleDto> CreateAsync(ScheduleInput input, CancellationToken ct);
    Task<ScheduleDto> UpdateAsync(int id, ScheduleInput input, CancellationToken ct);
    Task DeleteAsync(int id, CancellationToken ct);
}
