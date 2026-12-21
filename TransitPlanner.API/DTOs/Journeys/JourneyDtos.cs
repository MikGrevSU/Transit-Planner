namespace TransitPlanner.API.DTOs.Journeys;

public record JourneyRequestDto(int FromStopId, int ToStopId, string? Time = null,
    bool AllowTransfers = true, int Limit = 5);

public record JourneyStopDto(int Id, string Name);

public record JourneyVisitDto(int Id, string Name, DateTimeOffset Time);

public record JourneyResponseDto(JourneyStopDto FromStop, JourneyStopDto ToStop,
    DateTimeOffset RequestedTime, int MinimumTransferMinutes, IReadOnlyList<JourneyOptionDto> Journeys)
{
    /// <summary>Число вариантов после исключения повторов и применения limit.</summary>
    public int TotalResults => Journeys.Count;
}

public record JourneyOptionDto(IReadOnlyList<JourneySegmentDto> Segments)
{
    public bool IsRecommended { get; init; }
    public DateTimeOffset DepartureTime => Segments[0].DepartureTime;
    public DateTimeOffset ArrivalTime => Segments[^1].ArrivalTime;
    public int Transfers => Segments.Count - 1;
    public int TravelMinutes => Segments.Sum(s => s.DurationMinutes);
    /// <summary>Ожидание во время пересадки, уже включено в WaitingMinutes.</summary>
    public decimal TransferMinutes => Transfers == 0 ? 0 : Segments[1].WaitingMinutes;
    public decimal WaitingMinutes => Segments[0].WaitingMinutes + TransferMinutes;
    public decimal TotalMinutes => TravelMinutes + WaitingMinutes;
}

public record JourneySegmentDto(int RouteId, string RouteNumber, string RouteName, string Direction,
    DateTimeOffset DepartureTime, DateTimeOffset ArrivalTime, decimal WaitingMinutes,
    IReadOnlyList<JourneyVisitDto> Stops)
{
    public JourneyStopDto FromStop => new(Stops[0].Id, Stops[0].Name);
    public JourneyStopDto ToStop => new(Stops[^1].Id, Stops[^1].Name);
    public int DurationMinutes => (int)(ArrivalTime - DepartureTime).TotalMinutes;
}

public record DepartureDto(int RouteId, string RouteNumber, string RouteName, string Direction,
    JourneyStopDto TerminalStop, DateTimeOffset DepartureTime, decimal WaitingMinutes);
