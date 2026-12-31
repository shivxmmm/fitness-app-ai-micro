param(
    [string]$JavaHome = "C:\Program Files\Java\jdk-21"
)

$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$JavaExe = Join-Path $JavaHome "bin\java.exe"

$EnvFile = Join-Path $Root ".env"
if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line.Contains("=")) {
            $parts = $line.Split("=", 2)
            $key = $parts[0].Trim()
            $value = $parts[1].Trim()
            Set-Item -Path "Env:$key" -Value $value
        }
    }
    Write-Host "Loaded environment variables from .env" -ForegroundColor Cyan
}

if (-not (Test-Path $JavaExe)) {
    throw "Java not found at $JavaExe. Pass -JavaHome <path-to-jdk-21>."
}

function Test-Port {
    param([int]$Port)
    foreach ($addr in @("127.0.0.1", "::1")) {
        $family = if ($addr -eq "::1") {
            [System.Net.Sockets.AddressFamily]::InterNetworkV6
        } else {
            [System.Net.Sockets.AddressFamily]::InterNetwork
        }
        $client = New-Object System.Net.Sockets.TcpClient($family)
        try {
            $client.Connect($addr, $Port)
            $client.Close()
            return $true
        } catch {
            $client.Dispose()
        }
    }
    return $false
}

function Wait-Port {
    param([int]$Port, [string]$Name, [int]$TimeoutSeconds = 120)
    Write-Host "Waiting for $Name on port $Port..." -ForegroundColor Cyan
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
        if (Test-Port -Port $Port) {
            Write-Host "  $Name is ready on port $Port." -ForegroundColor Green
            return
        }
        Start-Sleep -Seconds 2
    }
    throw "Timed out waiting for $Name on port $Port."
}

$composeFile = Join-Path $Root "docker-compose.yml"
$infraServices = @("postgres", "rabbitmq", "keycloak")
if (Test-Port -Port 27017) {
    Write-Host "Local MongoDB already listening on port 27017; skipping Docker mongodb container." -ForegroundColor Cyan
} else {
    $infraServices += "mongodb"
}

Write-Host "Starting $($infraServices -join ', ') via Docker Compose..." -ForegroundColor Yellow
docker compose -f $composeFile up -d @infraServices

Wait-Port -Port 27017 -Name "MongoDB"
Wait-Port -Port 5432 -Name "PostgreSQL"
Wait-Port -Port 5672 -Name "RabbitMQ"
Wait-Port -Port 8181 -Name "Keycloak" -TimeoutSeconds 180

$LogDir = Join-Path $Root "logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

function Start-ServiceJar {
    param([string]$Folder, [string]$JarPrefix, [int]$Port)
    if (Test-Port -Port $Port) {
        Write-Host "$Folder is already running on port $Port, skipping." -ForegroundColor Cyan
        return
    }
    $jar = Get-ChildItem (Join-Path $Root "$Folder\target") -Filter "$JarPrefix-*.jar" |
        Where-Object { $_.Name -notmatch "plain" } |
        Select-Object -First 1
    if (-not $jar) {
        throw "JAR not found for $Folder in target/. Build with Maven first."
    }
    $outLog = Join-Path $LogDir "$Folder.out.log"
    $errLog = Join-Path $LogDir "$Folder.err.log"
    Write-Host "Starting $Folder ($($jar.Name))..." -ForegroundColor Yellow
    Start-Process -FilePath $JavaExe `
        -ArgumentList "-Djavax.net.ssl.trustStoreType=Windows-ROOT", "-jar", $jar.FullName `
        -WorkingDirectory (Join-Path $Root $Folder) `
        -RedirectStandardOutput $outLog `
        -RedirectStandardError $errLog `
        -WindowStyle Hidden | Out-Null
    Wait-Port -Port $Port -Name $Folder -TimeoutSeconds 120
}

Start-ServiceJar -Folder "configserver" -JarPrefix "configserver" -Port 8888
Start-ServiceJar -Folder "eureka" -JarPrefix "eureka" -Port 8761
Start-ServiceJar -Folder "userservice" -JarPrefix "userservice" -Port 8081
Start-ServiceJar -Folder "activityservice" -JarPrefix "activityservice" -Port 8082
Start-ServiceJar -Folder "aiservice" -JarPrefix "aiservice" -Port 8083
Start-ServiceJar -Folder "gateway" -JarPrefix "gateway" -Port 8080

if (Test-Port -Port 5173) {
    Write-Host "Frontend is already running on port 5173, skipping." -ForegroundColor Cyan
} else {
    Write-Host "Starting frontend dev server..." -ForegroundColor Yellow
    Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/c", "npm run dev" `
        -WorkingDirectory (Join-Path $Root "fitness-app-frontend") `
        -RedirectStandardOutput (Join-Path $LogDir "frontend.out.log") `
        -RedirectStandardError (Join-Path $LogDir "frontend.err.log") `
        -WindowStyle Hidden | Out-Null
    Wait-Port -Port 5173 -Name "Frontend (Vite)" -TimeoutSeconds 60
}

Write-Host ""
Write-Host "All services are running!" -ForegroundColor Green
Write-Host "  Frontend:          http://localhost:5173"
Write-Host "  API Gateway:       http://localhost:8080"
Write-Host "  Eureka Dashboard:  http://localhost:8761"
Write-Host "  Config Server:     http://localhost:8888"
Write-Host "  Keycloak Admin:    http://localhost:8181 (admin / admin)"
Write-Host "  RabbitMQ UI:       http://localhost:15672 (guest / guest)"
Write-Host "  Test App User:     testuser / password123"
Write-Host "  Logs directory:    $LogDir"
