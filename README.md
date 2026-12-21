# Transit Planner API

Учебный проект для пассажиров Алматы. Цель — помочь выбрать поездку на общественном транспорте с учётом времени ожидания и пересадок.

На первом этапе доступны стартовая страница, Swagger и проверка работы API. Схема БД, CRUD и поиск поездок пока не реализованы.

## Быстрый запуск

Нужен [.NET SDK 10](https://dotnet.microsoft.com/download/dotnet/10.0). Одного Runtime недостаточно. При первой сборке нужен доступ к NuGet.

```powershell
git clone https://github.com/MikGrevSU/Transit-Planner.git
cd Transit-Planner
dotnet build TransitPlanner.sln
dotnet run --project TransitPlanner.API
```

Откройте [главную страницу](http://localhost:5081/) или [Swagger](http://localhost:5081/swagger). Для остановки нажмите Ctrl+C.

Проверка из второго окна PowerShell

```powershell
Invoke-RestMethod http://localhost:5081/api/health
```

Запрос `GET /api/health` возвращает HTTP 200 и `{"status":"ok"}`. Он проверяет только доступность приложения.

## Устройство проекта

ASP.NET Core на C# позволяет обслуживать REST API и статические файлы из `wwwroot` одним приложением. Контроллер возвращает DTO. Контекст EF Core зарегистрирован через внедрение зависимостей и использует провайдер Npgsql для PostgreSQL.

Для запуска первого этапа PostgreSQL не требуется. Параметры подключения без пароля указаны в `TransitPlanner.API/appsettings.json` в разделе `ConnectionStrings`. Для своей БД передайте полную строку подключения через переменную окружения `ConnectionStrings__DefaultConnection`. Приложение не создаёт базу и не изменяет её при запуске.

## Участники

- Гревцев Михаил — серверная часть, конфигурация и проверка API.
- Ермашов Дамир — интеграция и проверка пользовательского интерфейса.
