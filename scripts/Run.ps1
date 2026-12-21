param(
    [switch]$Demo,
    [switch]$Admin,
    [switch]$OpenBrowser,
    [ValidateRange(1024, 65535)][int]$Port = 5081
)

$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
$base = "http://localhost:$Port"
$pgPort = 55435
$root = Join-Path $env:LOCALAPPDATA 'TransitPlanner\Demo17'
$data = Join-Path $root 'pgdata'
$log = Join-Path $root 'postgres.log'
$store = Join-Path $root 'postgres.xml'
$started = $false
$browserJob = $null

function Assert-CommandSucceeded([string]$message) {
    if ($LASTEXITCODE -ne 0) { throw $message }
}

function Test-PortInUse([int]$number) {
    return [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners().Port -contains $number
}

function Initialize-DemoCluster {
    [void][IO.Directory]::CreateDirectory($root)
    $password = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
    $credential = [PSCredential]::new('planner', (ConvertTo-SecureString $password -AsPlainText -Force))
    $credential | Export-Clixml -LiteralPath $store
    $temp = New-TemporaryFile
    try {
        Set-Content -LiteralPath $temp.FullName -Encoding ascii -Value $password
        initdb.exe -D $data -U planner --auth=scram-sha-256 --pwfile=$($temp.FullName) -E UTF8 --locale=Russian_Russia.1251
        Assert-CommandSucceeded 'Не удалось подготовить PostgreSQL.'
    } finally {
        Remove-Item -LiteralPath $temp.FullName
    }
}

try {
    if (!(Get-Command dotnet -ErrorAction SilentlyContinue) -or !(dotnet --list-sdks | Select-String '^10\.')) {
        throw 'Установите .NET SDK 10 и откройте PowerShell заново.'
    }
    if (Test-PortInUse $Port) {
        throw "Порт $Port занят. Укажите другой порт, например -Port 5090."
    }
    $pgBin = "$env:ProgramFiles\PostgreSQL\17\bin"
    if (Test-Path "$pgBin\pg_ctl.exe") { $env:Path = "$pgBin;$env:Path" }

    if ($Demo) {
        if (!(Get-Command initdb.exe -ErrorAction SilentlyContinue) -or
            !(Get-Command pg_ctl.exe -ErrorAction SilentlyContinue) -or
            !(pg_ctl.exe --version | Select-String ' 17\.')) {
            throw 'Установите PostgreSQL 17 (Server и Command Line Tools) или добавьте его bin в PATH.'
        }
        if ($Port -eq $pgPort) { throw "Порт $pgPort зарезервирован для демобазы." }
        $env:DOTNET_ENVIRONMENT = 'Production'
        Remove-Item Env:AdminApiKey -ErrorAction SilentlyContinue
        dotnet tool restore
        Assert-CommandSucceeded 'Не удалось восстановить dotnet-ef. Проверьте доступ к NuGet.'
    } else {
        $env:DOTNET_ENVIRONMENT = 'Development'
    }
    $env:ASPNETCORE_ENVIRONMENT = $env:DOTNET_ENVIRONMENT

    dotnet build TransitPlanner.sln --verbosity quiet
    Assert-CommandSucceeded 'Не удалось собрать проект. Проверьте SDK и доступ к NuGet.'

    if ($Demo) {
        if (!(Test-Path $data)) {
            if (Test-PortInUse $pgPort) { throw "Порт демобазы $pgPort занят." }
            Initialize-DemoCluster
        }
        if (!(Test-Path $store) -or !(Test-Path "$data\PG_VERSION")) {
            throw "Неполная конфигурация демобазы в $root. Проверьте журнал или используйте start.bat."
        }
        $password = (Import-Clixml -LiteralPath $store).GetNetworkCredential().Password
        $env:ConnectionStrings__DefaultConnection = "Host=127.0.0.1;Port=$pgPort;Database=transit_planner;Username=planner;Password=$password"
        pg_ctl.exe status -D $data *> $null
        if ($LASTEXITCODE -ne 0) {
            pg_ctl.exe -D $data -l $log -o "-h 127.0.0.1 -p $pgPort" -w start
            Assert-CommandSucceeded "Проверьте порт $pgPort и журнал $log."
            $started = $true
        }
        Write-Host 'Применение миграций...'
        $migration = dotnet ef database update --no-build --project TransitPlanner.API
        if ($LASTEXITCODE) {
            $migration | Out-Host
            throw 'Не удалось применить миграции.'
        }
        dotnet run --project TransitPlanner.API --no-build --no-launch-profile -- --seed
        Assert-CommandSucceeded 'Ошибка загрузки учебной сети.'
    }

    if ($Admin) {
        $inputKey = Read-Host 'Задайте ключ на этот запуск (латинские буквы и цифры, от 12 символов)' -AsSecureString
        $env:AdminApiKey = [PSCredential]::new('admin', $inputKey).GetNetworkCredential().Password
        if ($env:AdminApiKey -cnotmatch '^[A-Za-z0-9]{12,}$') { throw 'Введите не менее 12 латинских букв или цифр.' }
    }
    if ($OpenBrowser) {
        $browserJob = Start-Job -ErrorAction SilentlyContinue -ArgumentList $base -ScriptBlock {
            param($url)
            Remove-Item Env:AdminApiKey, Env:ConnectionStrings__DefaultConnection -ErrorAction SilentlyContinue
            for ($i = 0; $i -lt 30; $i++) {
                try {
                    $health = Invoke-RestMethod "$url/api/health" -TimeoutSec 2
                    if ($health.status -eq 'ok') {
                        Start-Process "$url/" -ErrorAction SilentlyContinue
                        return
                    }
                } catch {
                    # Пока сервер запускается, соединение может быть недоступно.
                }
                Start-Sleep -Milliseconds 500
            }
        }
    }
    Write-Host "После запуска откройте $base/ или $base/swagger. Остановка сервера — Ctrl+C."
    dotnet run --project TransitPlanner.API --no-build --no-launch-profile -- --urls $base
    Assert-CommandSucceeded 'Сервер завершился с ошибкой.'
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
} finally {
    if ($browserJob) { Remove-Job $browserJob -Force -ErrorAction SilentlyContinue }
    if ($started) { pg_ctl.exe -D $data -m fast -w stop }
}
