using System.ComponentModel.DataAnnotations;

namespace TransitPlanner.API.DTOs.Stops;

public sealed class StopInput
{
    [Required(ErrorMessage = "Укажите название остановки.")]
    [RegularExpression(@"[^\0]*", ErrorMessage = "Текст содержит недопустимый символ.")]
    [MaxLength(150, ErrorMessage = "Название не должно превышать 150 символов.")]
    public string Name { get; init; } = "";

    [Range(typeof(decimal), "-90", "90", ErrorMessage = "Широта должна быть от −90 до 90.")]
    public decimal? Latitude { get; init; }

    [Range(typeof(decimal), "-180", "180", ErrorMessage = "Долгота должна быть от −180 до 180.")]
    public decimal? Longitude { get; init; }
}

public record StopDto(int Id, string Name, decimal? Latitude, decimal? Longitude);
