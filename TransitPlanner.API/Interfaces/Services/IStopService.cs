using TransitPlanner.API.DTOs.Stops;

namespace TransitPlanner.API.Interfaces.Services;

public interface IStopService
{
    Task<List<StopDto>> ListAsync(string? search, CancellationToken ct);
    Task<StopDto> GetAsync(int id, CancellationToken ct);
    Task<StopDto> CreateAsync(StopInput input, CancellationToken ct);
    Task<StopDto> UpdateAsync(int id, StopInput input, CancellationToken ct);
    Task DeleteAsync(int id, CancellationToken ct);
}
