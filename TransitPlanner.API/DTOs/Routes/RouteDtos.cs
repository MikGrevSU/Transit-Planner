using System.ComponentModel.DataAnnotations;

namespace TransitPlanner.API.DTOs.Routes;

public sealed class RouteInput
{
    [Required(ErrorMessage = "Укажите номер маршрута.")]
    [RegularExpression(@"[^\0]*", ErrorMessage = "Текст содержит недопустимый символ.")]
    [MaxLength(20, ErrorMessage = "Номер не должен превышать 20 символов.")]
    public string Number { get; init; } = "";

    [Required(ErrorMessage = "Укажите название маршрута.")]
    [RegularExpression(@"[^\0]*", ErrorMessage = "Текст содержит недопустимый символ.")]
    [MaxLength(150, ErrorMessage = "Название не должно превышать 150 символов.")]
    public string Name { get; init; } = "";

    [Required(ErrorMessage = "Укажите направление.")]
    [RegularExpression(@"[^\0]*", ErrorMessage = "Текст содержит недопустимый символ.")]
    [MaxLength(150, ErrorMessage = "Направление не должно превышать 150 символов.")]
    public string Direction { get; init; } = "";

    public bool IsActive { get; init; } = true;
}

public record RouteDto(int Id, string Number, string Name, string Direction, bool IsActive);
