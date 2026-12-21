# Transit Planner API

Учебный сервис для пассажиров Алматы. API сравнивает прямые поездки и варианты с одной пересадкой, показывает ближайшие отправления и позволяет управлять остановками, направлениями и расписанием. Данные учебные.

## Запуск на Windows

Нужны [Git](https://git-scm.com/download/win), [.NET SDK 10](https://dotnet.microsoft.com/download/dotnet/10.0), [PostgreSQL 17](https://www.postgresql.org/download/windows/) с Command Line Tools и доступ к NuGet. Одного .NET Runtime недостаточно.

**1. Откройте PowerShell.** Если в списке нет SDK 10.0.x, выполните `winget install Microsoft.DotNet.SDK.10` и перезапустите PowerShell.

```powershell
dotnet --list-sdks
git clone https://github.com/MikGrevSU/Transit-Planner.git
cd Transit-Planner
dotnet tool restore
dotnet build TransitPlanner.sln
```

**2. Один раз создайте роль и отдельную базу на запущенном PostgreSQL.** Команды рассчитаны на локальный сервер на порту 5432. Сначала придумайте пароль для `transit_app`. При запросе пароля пользователя `postgres` введите пароль, заданный при установке PostgreSQL.

```powershell
$env:Path = "$env:ProgramFiles\PostgreSQL\17\bin;$env:Path"
createuser -h localhost -U postgres --login --pwprompt transit_app
createdb -h localhost -U postgres -O transit_app -E UTF8 transit_planner
```

**3. Сохраните подключение в User Secrets.** Введите пароль роли `transit_app`. Если у вас другой сервер, замените адрес, порт, имя базы и роль. Для уже настроенного проекта повторять этот шаг не нужно.

```powershell
$password = Read-Host 'Пароль transit_app' -AsSecureString
$cs = New-Object System.Data.Common.DbConnectionStringBuilder
$cs.set_ConnectionString('Host=localhost;Port=5432;Database=transit_planner;Username=transit_app')
$cs['Password'] = [PSCredential]::new('transit_app', $password).GetNetworkCredential().Password
$OutputEncoding = [Text.UTF8Encoding]::new($false)
@{ 'ConnectionStrings:DefaultConnection' = $cs.get_ConnectionString() } | ConvertTo-Json -Compress | dotnet user-secrets set --project TransitPlanner.API
```

Вместо User Secrets можно задать переменную окружения `ConnectionStrings__DefaultConnection`. Пароль в репозиторий не добавляйте.

**4. Примените миграцию и запустите приложение.**

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet ef database update --project TransitPlanner.API
dotnet run --project TransitPlanner.API -- --seed
dotnet run --project TransitPlanner.API
```

На пустой базе `--seed` добавляет 17 остановок, 5 номеров автобусов, 10 направлений, 52 позиции и 320 отправлений. Если уже есть остановки или маршруты, заполнение пропускается. Для повторного запуска при работающем PostgreSQL достаточно `dotnet run --project TransitPlanner.API`.

Откройте [главную](http://localhost:5081/), [Swagger](http://localhost:5081/swagger) или [OpenAPI JSON](http://localhost:5081/swagger/v1/swagger.json). Остановка сервера — Ctrl+C. На этом этапе операции записи доступны без авторизации. Используйте проект локально.

## Поиск поездок

В [Swagger](http://localhost:5081/swagger) откройте `GET /api/journeys/plan`. Укажите разные `fromStopId` и `toStopId`. Параметр `time` задаёт время Алматы на сегодня в формате `HH:mm`. Если пропустить его, поиск начнётся с текущего момента. По умолчанию `allowTransfers=true` и `limit=5`. Допустимый лимит — от 1 до 20.

- [Площадь Республики → Достык в 09:01](http://localhost:5081/api/journeys/plan?fromStopId=5&toStopId=13&time=09:01) — № 32 и № 12 через Центральный стадион. Прибытие в 09:32, всего 31 минута, включая 9 минут ожидания.
- [Та же поездка без пересадок](http://localhost:5081/api/journeys/plan?fromStopId=5&toStopId=13&time=09:01&allowTransfers=false) — № 45, прибытие в 09:38.
- [Ближайшие отправления с Орбиты](http://localhost:5081/api/stops/8/departures?time=09:00&limit=3) — `GET /api/stops/{id}/departures` принимает те же `time` и `limit`.

Расписание повторяется ежедневно. Сервер ищет варианты с прибытием в пределах 24 часов. Сначала сравнивает время прибытия, затем число пересадок и ожидание. Первый вариант отмечен `isRecommended`. Минимум на пересадку задан в `JourneyPlanner:MinimumTransferMinutes` в `appsettings.json` и равен 3 минутам. Время пересадки уже входит в общее ожидание.

Если пути нет, API возвращает 200 и пустой массив `journeys`. Одинаковые остановки или некорректное время дают 400, неизвестная остановка — 404.

## Проверка API

[GET /api/health](http://localhost:5081/api/health) проверяет доступность приложения. Для проверки БД откройте [поиск «Абая»](http://localhost:5081/api/stops?search=Абая). В исходной демобазе доступны [направления через Абая](http://localhost:5081/api/stops/12/routes), [остановки первого направления](http://localhost:5081/api/routes/1/stops) и [его расписание](http://localhost:5081/api/routes/1/schedule).

| Коллекция для GET и POST | Запись для GET, PUT и DELETE |
|---|---|
| `/api/stops` | `/api/stops/{id}` |
| `/api/routes` | `/api/routes/{id}` |
| `/api/routes/{routeId}/stops` | `/api/routes/{routeId}/stops/{id}` |
| `/api/schedules` | `/api/schedules/{id}` |

В Swagger создайте остановку через POST `/api/stops` с телом `{"name":"Проверка"}`. Ответ 201 содержит адрес в `Location`. По этому адресу прочитайте запись, измените её через PUT и удалите через DELETE. После 204 повторный GET вернёт 404.

У позиции маршрута собственный `id`, а `stopId` указывает на остановку. Первая позиция имеет номер 1 и время 0 минут. Далее время строго возрастает. Отправления задаются по времени Алматы в формате `HH:mm:ss`. Удаление направления удаляет его позиции и расписание. Попытка удалить используемую остановку возвращает 409.

## Устройство проекта и команда

ASP.NET Core на C# обслуживает сайт и API одним приложением. Контроллеры принимают DTO, сервисы проверяют правила, репозитории работают с PostgreSQL через EF Core и Npgsql. Связи и ограничения создаёт миграция `InitialCreate`.

- Гревцев Михаил — серверная часть, база данных и проверка API.
- Ермашов Дамир — интеграция и проверка пользовательского интерфейса.
