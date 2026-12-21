# Transit Planner API

Учебный проект по планированию поездок на общественном транспорте Алматы. Цель — помочь пассажиру выбрать вариант с самым ранним прибытием с учётом ожидания автобуса и пересадки. Расписание вымышленное.

- На главной странице выберите две остановки и время. Сравните поездки, раскройте промежуточные остановки и включите «Без пересадок».
- В разделе «Маршруты» найдите автобус по номеру, выберите направление и посмотрите остановки и расписание.
- Через REST API можно получить ближайшие отправления, рассчитать поездку и управлять транспортной сетью. Для записи требуется ключ администратора.

## Быстрый запуск на Windows

**Нужны [.NET SDK 10](https://dotnet.microsoft.com/download/dotnet/10.0) и [PostgreSQL 17](https://www.postgresql.org/download/windows/)** с компонентами Server и Command Line Tools. Одного .NET Runtime недостаточно. При первом запуске нужен интернет.

1. [Скачайте ZIP проекта](https://github.com/MikGrevSU/Transit-Planner/archive/refs/heads/main.zip) и распакуйте его целиком.
2. В папке с `TransitPlanner.sln` дважды щёлкните **`demo.bat`**. База и расписание подготовятся автоматически.
3. Дождитесь открытия сайта. Если браузер не открылся, перейдите на [localhost:5081](http://localhost:5081/). Оставьте окно запуска открытым. Для остановки нажмите **Ctrl+C**.

**Пример поездки** — выберите «Орбита» → «Достык», укажите `09:00` и нажмите «Найти маршрут». Автобус № 12 прибывает в 09:32.

**Для проверки CRUD** запустите **`admin.bat`** вместо `demo.bat`. Если демо уже работает, сначала остановите его. Придумайте временный ключ из латинских букв и цифр длиной от 12 символов. Ввод скрыт. Нажмите Enter и введите тот же ключ в разделе [Управление](http://localhost:5081/admin.html) или в Swagger через **Authorize**.

<details>
<summary><strong>Установка SDK, запуск через PowerShell и решение проблем</strong></summary>

Проверьте установленные SDK в Windows PowerShell.

```powershell
dotnet --list-sdks
```

Если нет версии 10.0.x, установите её по ссылке выше или выполните команду ниже.

```powershell
winget install Microsoft.DotNet.SDK.10
```

**После установки перезапустите PowerShell** и повторите проверку.

```powershell
dotnet --list-sdks
```

Если Windows блокирует сценарий из скачанного ZIP, используйте [Git](https://git-scm.com/download/win). Эти же команды подходят для запуска без скачивания ZIP.

```powershell
git clone https://github.com/MikGrevSU/Transit-Planner.git
cd Transit-Planner
.\demo.bat
```

### Как работают сценарии

| Команда из корня решения | Назначение |
|---|---|
| `.\demo.bat -Admin` | То же, что `.\admin.bat`. Запрашивает ключ на один запуск. |
| `.\demo.bat` | Создаёт демобазу, применяет миграцию и загружает учебные данные. Изменения через API закрыты. |
| `.\start.bat` | Собирает сайт и API и использует уже настроенную базу в режиме Development. Для разового ключа добавьте `-Admin`. |
| `.\test.bat` | Запускает модульные тесты xUnit без PostgreSQL и работающего сайта. |

Демонстрационный PostgreSQL слушает `127.0.0.1:55435`. Данные и журнал `postgres.log` хранятся в `%LOCALAPPDATA%\TransitPlanner\Demo17`. Случайный пароль защищён средствами профиля Windows. Повторный запуск сохраняет изменения и пропускает заполнение непустой базы. Другие базы и службы PostgreSQL остаются без изменений.

В исходном наборе 17 остановок, 5 номеров автобусов, 10 направлений, 52 позиции и 320 ежедневных отправлений.

Если порт 5081 занят, используйте `.\demo.bat -Admin -Port 5090` и замените порт в ссылках. Для нестандартной установки PostgreSQL добавьте каталог `bin` версии 17 в `PATH`.

</details>

## Что проверить

| Адрес | Что проверить |
|---|---|
| [Главная](http://localhost:5081/) | Поиск поездки |
| [Маршруты](http://localhost:5081/routes.html) | Два направления № 12, остановки и расписание |
| [Swagger UI](http://localhost:5081/swagger) · [OpenAPI JSON](http://localhost:5081/swagger/v1/swagger.json) | Все 26 операций, примеры тел запросов и коды ответов |
| [Состояние API](http://localhost:5081/api/health) | HTTP 200 и `{"status":"ok"}` без обращения к БД |
| [Управление](http://localhost:5081/admin.html) | Введите ключ, заданный при запуске `admin.bat`. Можно изменять остановки, маршруты, порядок остановок и расписание. Для выхода нажмите «Выйти». |
| [Разработчикам](http://localhost:5081/developers.html) | Примеры HTTP, Python и JavaScript, ответ API и ссылка на Swagger |

## Поиск поездок

В [Swagger](http://localhost:5081/swagger) откройте `GET /api/journeys/plan`. Укажите разные `fromStopId` и `toStopId`. Параметр `time` задаёт время Алматы на сегодня в формате `HH:mm`. Если пропустить его, поиск начнётся с текущего момента. По умолчанию `allowTransfers=true` и `limit=5`. Допустимый лимит — от 1 до 20.

- [Площадь Республики → Достык в 09:01](http://localhost:5081/api/journeys/plan?fromStopId=5&toStopId=13&time=09:01) — № 32 и № 12 через Центральный стадион. Прибытие в 09:32, всего 31 минута, включая 9 минут ожидания.
- [Та же поездка без пересадок](http://localhost:5081/api/journeys/plan?fromStopId=5&toStopId=13&time=09:01&allowTransfers=false) — № 45, прибытие в 09:38.
- [Ближайшие отправления с Орбиты](http://localhost:5081/api/stops/8/departures?time=09:00&limit=3) — `GET /api/stops/{id}/departures` принимает те же `time` и `limit`.

Расписание повторяется ежедневно. Сервер ищет варианты с прибытием в пределах 24 часов. Сначала сравнивает время прибытия, затем число пересадок и ожидание. Первый вариант отмечен `isRecommended`. Минимум на пересадку задан в `JourneyPlanner:MinimumTransferMinutes` в `appsettings.json` и равен 3 минутам. Время пересадки уже входит в общее ожидание.

Если пути нет, API возвращает 200 и пустой массив `journeys`. Одинаковые остановки или некорректное время дают 400, неизвестная остановка — 404.

## REST API и проверка CRUD

Все GET-запросы публичные. POST, PUT, PATCH и DELETE требуют заголовок `X-API-Key`. Если ключ на сервере не задан, запись закрыта. Для проверки запустите `admin.bat`, нажмите **Authorize** в Swagger и введите свой ключ без префикса. Выполните POST `/api/admin/verify`. Успешный ответ — 204. Неверный ключ даёт 401. Проверка не создаёт сессию. Заголовок нужен для каждой операции записи.

[GET /api/health](http://localhost:5081/api/health) проверяет доступность приложения. Для проверки БД откройте [поиск «Абая»](http://localhost:5081/api/stops?search=Абая). В исходной демобазе доступны [направления через Абая](http://localhost:5081/api/stops/12/routes), [остановки первого направления](http://localhost:5081/api/routes/1/stops) и [его расписание](http://localhost:5081/api/routes/1/schedule).

| Коллекция для GET и POST | Запись для GET, PUT и DELETE |
|---|---|
| `/api/stops` | `/api/stops/{id}` |
| `/api/routes` | `/api/routes/{id}` |
| `/api/routes/{routeId}/stops` | `/api/routes/{routeId}/stops/{id}` |
| `/api/schedules` | `/api/schedules/{id}` |

В Swagger создайте остановку через POST `/api/stops` с телом `{"name":"Проверка"}`. Ответ 201 содержит адрес в `Location`. По этому адресу прочитайте запись, измените её через PUT и удалите через DELETE. После 204 повторный GET вернёт 404.

У позиции маршрута собственный `id`, а `stopId` указывает на остановку. Первая позиция имеет номер 1 и время 0 минут. Далее время строго возрастает. Отправления задаются по времени Алматы в формате `HH:mm:ss`. Удаление направления удаляет его позиции и расписание. Попытка удалить используемую остановку возвращает 409.

Ошибки возвращаются в формате `application/problem+json`. Для ошибок ввода смотрите `errors`. При недоступности БД сервер возвращает 503, при внутренней ошибке — 500. Для поиска ошибки в журнале используйте `traceId`.

## Тесты

В корне проекта выполните команды ниже или запустите `.\test.bat`.

```powershell
dotnet restore
dotnet build
dotnet test
```

В `TransitPlanner.Tests` тесты xUnit проверяют расчёт поездок, пересадки на границе допустимого времени, переход через полночь, валидацию параметров, CRUD остановок, авторизацию и обработку ошибок. Они используют фиксированные часы и данные в памяти. Проверку связей PostgreSQL выполните через Swagger на демобазе.

<details>
<summary><strong>Ручной запуск со своей базой PostgreSQL 17</strong></summary>

**1. Восстановите пакеты в корне решения.**

```powershell
dotnet tool restore
dotnet restore
dotnet build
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
.\start.bat -Admin
```

При следующих запусках используйте `.\start.bat` или `dotnet run --project TransitPlanner.API`. Для постоянного ключа в режиме разработки используйте User Secrets с параметром `AdminApiKey` или одноимённую переменную окружения. Сценарий `-Admin` задаёт собственный ключ только для текущего запуска. Не включайте ключ в URL, код сайта и файлы Git.

Клиенты с других сайтов могут читать API. Для записи из браузера с другого сайта задайте точный доверенный адрес в `Cors__TrustedOrigins__0` до запуска сервера. По умолчанию список пуст. Для встроенного сайта и Swagger настройка не требуется. Вне localhost используйте HTTPS.

</details>

## Архитектура

C# даёт строгую типизацию моделей и времени. ASP.NET Core позволяет обслуживать сайт и REST API одним процессом, поддерживает валидацию, внедрение зависимостей и асинхронные запросы. Интерфейс написан на HTML, CSS и JavaScript и обращается к API через Fetch.

```text
Контроллеры → сервисы → репозитории → AppDbContext → PostgreSQL
```

Контроллеры принимают HTTP-запросы и возвращают DTO. Сервисы проверяют правила. Репозитории загружают данные через EF Core и Npgsql с передачей `CancellationToken`. Для планирования сервер загружает нужные направления и расписание заранее. `JourneyCalculator` сравнивает поездки в памяти.

Миграция `InitialCreate` создаёт четыре таблицы. `RouteStops` связывает `Stops` и `TransportRoutes` и задаёт порядок остановок. `Schedules` хранит время отправления для каждого направления. Обратное направление — самостоятельная запись.

## Участники

- **Гревцев Михаил** — серверная часть, схема PostgreSQL, планирование поездок, защита API, тесты, запуск и README.
- **Ермашов Дамир** — интеграция главной страницы, каталога маршрутов, автодополнения и отображения поездок, проверка интерфейса.
