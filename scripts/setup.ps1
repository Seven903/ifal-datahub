# ============================================================
#  IFAL DataHub — Setup local (Windows 11)
#  Executa como: .\scripts\setup.ps1
# ============================================================

$ErrorActionPreference = "Stop"

function Write-Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Write-Ok($msg)   { Write-Host "    OK: $msg" -ForegroundColor Green }
function Write-Err($msg)  { Write-Host "    ERRO: $msg" -ForegroundColor Red }

Write-Host @"

  ██╗███████╗ █████╗ ██╗         ██████╗  █████╗ ████████╗ █████╗ ██╗  ██╗██╗   ██╗██████╗
  ██║██╔════╝██╔══██╗██║         ██╔══██╗██╔══██╗╚══██╔══╝██╔══██╗██║  ██║██║   ██║██╔══██╗
  ██║█████╗  ███████║██║         ██║  ██║███████║   ██║   ███████║███████║██║   ██║██████╔╝
  ██║██╔══╝  ██╔══██║██║         ██║  ██║██╔══██║   ██║   ██╔══██║██╔══██║██║   ██║██╔══██╗
  ██║██║     ██║  ██║███████╗    ██████╔╝██║  ██║   ██║   ██║  ██║██║  ██║╚██████╔╝██████╔╝
  ╚═╝╚═╝     ╚═╝  ╚═╝╚══════╝    ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚═════╝
  Setup local — Windows 11
"@ -ForegroundColor Green

# ── 1. Verificar pré-requisitos ──────────────────────────────

Write-Step "Verificando pré-requisitos"

$nodeVersion = node --version 2>$null
if (-not $nodeVersion) { Write-Err "Node.js não encontrado. Instale em https://nodejs.org (v20+)"; exit 1 }
Write-Ok "Node.js $nodeVersion"

$pnpmVersion = pnpm --version 2>$null
if (-not $pnpmVersion) {
    Write-Host "    Instalando pnpm..." -ForegroundColor Yellow
    npm install -g pnpm@9.1.0
}
Write-Ok "pnpm $(pnpm --version)"

# Verificar PostgreSQL
$pgReady = psql -U postgres -c "SELECT 1" 2>$null
if (-not $pgReady) {
    Write-Err "PostgreSQL não encontrado ou não está rodando."
    Write-Host "    Inicie o PostgreSQL pelo Services (services.msc) ou pelo pgAdmin." -ForegroundColor Yellow
    exit 1
}
Write-Ok "PostgreSQL conectado"

# Verificar Redis
$redisOk = redis-cli ping 2>$null
if ($redisOk -ne "PONG") {
    Write-Host "    Redis não encontrado. Tentando iniciar via Memurai ou Redis for Windows..." -ForegroundColor Yellow
    Write-Host "    Se não tiver Redis, instale Memurai: https://www.memurai.com/get-memurai" -ForegroundColor Yellow
    Write-Host "    Ou use WSL2: wsl --install e depois sudo apt install redis-server" -ForegroundColor Yellow
    $continue = Read-Host "    Continuar sem Redis? (os jobs BullMQ não vão funcionar) [s/N]"
    if ($continue -ne "s") { exit 1 }
}
else { Write-Ok "Redis respondeu PONG" }

# ── 2. Criar banco de dados ──────────────────────────────────

Write-Step "Configurando banco de dados PostgreSQL"

$dbExists = psql -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='datahub'" 2>$null
if ($dbExists -ne "1") {
    Write-Host "    Criando banco 'datahub' e usuário 'datahub'..." -ForegroundColor Yellow
    psql -U postgres -c "CREATE USER datahub WITH PASSWORD 'datahub_secret';" 2>$null
    psql -U postgres -c "CREATE DATABASE datahub OWNER datahub;" 2>$null
    psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE datahub TO datahub;" 2>$null
    Write-Ok "Banco criado"
} else {
    Write-Ok "Banco 'datahub' já existe"
}

# ── 3. Copiar .env ───────────────────────────────────────────

Write-Step "Configurando variáveis de ambiente"

$rootEnv = ".\.env"
if (-not (Test-Path $rootEnv)) {
    Copy-Item ".\.env.example" $rootEnv
    Write-Ok ".env criado a partir de .env.example"
    Write-Host "    IMPORTANTE: edite .env e configure JWT_SECRET e JWT_REFRESH_SECRET!" -ForegroundColor Yellow
} else {
    Write-Ok ".env já existe"
}

$apiEnv = ".\apps\api\.env"
if (-not (Test-Path $apiEnv)) {
    Copy-Item ".\apps\api\.env.example" $apiEnv
    Write-Ok "apps/api/.env criado"
} else {
    Write-Ok "apps/api/.env já existe"
}

$webEnv = ".\apps\web\.env.local"
if (-not (Test-Path $webEnv)) {
    Copy-Item ".\apps\web\.env.example" $webEnv 2>$null
    if (-not $?) {
        @"
NEXT_PUBLIC_APP_NAME=IFAL DataHub
NEXT_PUBLIC_APP_VERSION=1.0.0
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
"@ | Out-File -FilePath $webEnv -Encoding UTF8
    }
    Write-Ok "apps/web/.env.local criado"
} else {
    Write-Ok "apps/web/.env.local já existe"
}

# ── 4. Instalar dependências ─────────────────────────────────

Write-Step "Instalando dependências (pnpm install)"
pnpm install --no-frozen-lockfile
Write-Ok "Dependências instaladas"

# ── 5. Gerar Prisma client e rodar migrations ────────────────

Write-Step "Gerando Prisma client"
Set-Location apps\api
pnpm prisma generate
Write-Ok "Prisma client gerado"

Write-Step "Rodando migrations"
pnpm prisma migrate deploy
Write-Ok "Migrations aplicadas"

Write-Step "Rodando seed (fontes de dados + admin)"
if (Test-Path "prisma\seed.ts") {
    npx ts-node prisma\seed.ts
    Write-Ok "Seed executado"
} else {
    Write-Ok "Sem seed file (dados inseridos pelo init.sql)"
}

Set-Location ..\..

# ── 6. Resumo ────────────────────────────────────────────────

Write-Host @"

  ✅ Setup concluído!

  Para iniciar o projeto:

    pnpm dev              → inicia API (4000) + Web (3000) em paralelo
    pnpm dev:api          → só a API
    pnpm dev:web          → só o frontend
    pnpm dev:metrics      → abre Grafana em http://localhost:4001 (se configurado)

  Acesse:
    Frontend  → http://localhost:3000
    API       → http://localhost:4000
    Swagger   → http://localhost:4000/api/docs
    Métricas  → http://localhost:4000/api/metrics

  Login padrão: admin@ifal.edu.br / datahub@2026

"@ -ForegroundColor Green
