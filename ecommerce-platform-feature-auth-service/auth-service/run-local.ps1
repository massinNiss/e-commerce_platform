# Local Development Setup and Run Script
# Run this from the root directory of the project

param(
    [Parameter(Mandatory=$false)]
    [ValidateSet("setup", "backend", "frontend", "all")]
    [string]$Mode = "all"
)

$RootDir = Get-Location
$BackendDir = Join-Path $RootDir "backend"
$FrontendDir = Join-Path $RootDir "frontend"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Full Stack Local Development Runner" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

function Check-PostgreSQL {
    Write-Host "Checking PostgreSQL connection..." -ForegroundColor Yellow
    try {
        $null = psql -U postgres -h localhost -p 5433 -c "SELECT version();" 2>$null
        Write-Host "✓ PostgreSQL is running!" -ForegroundColor Green
        return $true
    }
    catch {
        Write-Host "✗ PostgreSQL is not running or not accessible" -ForegroundColor Red
        Write-Host "  Make sure PostgreSQL is installed and running on port 5433" -ForegroundColor Yellow
        Write-Host "  Default connection string: postgres://postgres:aissam2020@localhost:5433/authdb" -ForegroundColor Yellow
        return $false
    }
}

function Create-Database {
    Write-Host "Creating database if it doesn't exist..." -ForegroundColor Yellow
    try {
        $null = psql -U postgres -h localhost -p 5433 -tc "SELECT 1 FROM pg_database WHERE datname = 'authdb'" 2>$null
        $dbExists = $LASTEXITCODE -eq 0
        
        if (-not $dbExists) {
            Write-Host "Creating authdb database..." -ForegroundColor Yellow
            psql -U postgres -h localhost -p 5433 -c "CREATE DATABASE authdb;" 2>$null
            Write-Host "✓ Database created!" -ForegroundColor Green
        }
        else {
            Write-Host "✓ Database already exists!" -ForegroundColor Green
        }
        return $true
    }
    catch {
        Write-Host "✗ Failed to create database: $_" -ForegroundColor Red
        return $false
    }
}

function Setup-Backend {
    Write-Host "`nSetting up backend..." -ForegroundColor Cyan
    
    if (-not (Test-Path $BackendDir)) {
        Write-Host "✗ Backend directory not found at $BackendDir" -ForegroundColor Red
        return $false
    }
    
    # Check PostgreSQL
    if (-not (Check-PostgreSQL)) {
        return $false
    }
    
    # Create database
    if (-not (Create-Database)) {
        return $false
    }
    
    # Run migrations
    Write-Host "Running database migrations..." -ForegroundColor Yellow
    Push-Location $BackendDir
    try {
        alembic upgrade head
        Write-Host "✓ Migrations completed!" -ForegroundColor Green
    }
    catch {
        Write-Host "✗ Migration failed: $_" -ForegroundColor Red
        Pop-Location
        return $false
    }
    Pop-Location
    
    return $true
}

function Setup-Frontend {
    Write-Host "`nSetting up frontend..." -ForegroundColor Cyan
    
    if (-not (Test-Path $FrontendDir)) {
        Write-Host "✗ Frontend directory not found at $FrontendDir" -ForegroundColor Red
        return $false
    }
    
    Push-Location $FrontendDir
    try {
        if (-not (Test-Path "node_modules")) {
            Write-Host "Installing npm dependencies..." -ForegroundColor Yellow
            npm install
            Write-Host "✓ Frontend dependencies installed!" -ForegroundColor Green
        }
        else {
            Write-Host "✓ Frontend dependencies already installed!" -ForegroundColor Green
        }
    }
    catch {
        Write-Host "✗ Frontend setup failed: $_" -ForegroundColor Red
        Pop-Location
        return $false
    }
    Pop-Location
    
    return $true
}

function Start-Backend {
    Write-Host "`n========================================" -ForegroundColor Cyan
    Write-Host "Starting Backend Server" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "Backend will be available at: http://localhost:8000" -ForegroundColor Green
    Write-Host "API Docs: http://localhost:8000/docs" -ForegroundColor Green
    Write-Host ""
    
    Push-Location $BackendDir
    fastapi dev app/main.py
    Pop-Location
}

function Start-Frontend {
    Write-Host "`n========================================" -ForegroundColor Cyan
    Write-Host "Starting Frontend Dev Server" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host "Frontend will be available at: http://localhost:5173" -ForegroundColor Green
    Write-Host ""
    
    Push-Location $FrontendDir
    npm run dev
    Pop-Location
}

# Main execution
switch ($Mode) {
    "setup" {
        Write-Host "Running setup only (no servers started)" -ForegroundColor Yellow
        Setup-Backend | Out-Null
        Setup-Frontend | Out-Null
        Write-Host "`n✓ Setup complete! Use -Mode backend or -Mode frontend to start servers." -ForegroundColor Green
    }
    "backend" {
        Write-Host "Starting backend only..." -ForegroundColor Yellow
        if (Setup-Backend) {
            Start-Backend
        }
    }
    "frontend" {
        Write-Host "Starting frontend only..." -ForegroundColor Yellow
        if (Setup-Frontend) {
            Start-Frontend
        }
    }
    "all" {
        Write-Host "Running full setup and starting both servers..." -ForegroundColor Yellow
        Write-Host "You will need two terminal windows for this to work properly." -ForegroundColor Yellow
        Write-Host ""
        Write-Host "Starting backend setup..." -ForegroundColor Cyan
        if (Setup-Backend) {
            Write-Host "`n✓ Backend setup complete!" -ForegroundColor Green
            Write-Host "`nTo run both servers:" -ForegroundColor Yellow
            Write-Host "  Terminal 1: .\run-local.ps1 -Mode backend" -ForegroundColor Cyan
            Write-Host "  Terminal 2: .\run-local.ps1 -Mode frontend" -ForegroundColor Cyan
            Write-Host ""
            Write-Host "Or manually:" -ForegroundColor Yellow
            Write-Host "  Backend: cd backend; fastapi dev app/main.py" -ForegroundColor Cyan
            Write-Host "  Frontend: cd frontend; npm run dev" -ForegroundColor Cyan
        }
        
        if (Setup-Frontend) {
            Write-Host "`n✓ Frontend setup complete!" -ForegroundColor Green
        }
    }
}

Write-Host ""
