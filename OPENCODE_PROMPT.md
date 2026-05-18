# IFAL DataHub — Prompt para OpenCode CLI

## Contexto

Você é um agente de execução de código. Sua tarefa é configurar e iniciar o projeto
**IFAL DataHub** — um monorepo pnpm + Turborepo com:

- `apps/api/` — backend NestJS 10 + Prisma + PostgreSQL + Redis + BullMQ
- `apps/web/` — frontend Next.js 15 + React 19 + TailwindCSS

O projeto já está extraído em:
```
C:\Users\danie\Meus_Arquivos\steam verde\ifal-datahub\
```

---

## Ambiente assumido

- Windows 11
- Node.js 20+ instalado
- pnpm 9+ instalado
- PostgreSQL 16 rodando em localhost:5432 com usuário `postgres`
- Redis rodando em localhost:6379 (Memurai ou similar)

Se qualquer pré-requisito estiver faltando, instale antes de continuar.

---

## Instruções de execução (siga nessa ordem exata)

### PASSO 1 — Entrar na pasta raiz do projeto

```powershell
cd "C:\Users\danie\Meus_Arquivos\steam verde\ifal-datahub"
```

---

### PASSO 2 — Instalar dependências

```powershell
pnpm install --no-frozen-lockfile
```

Aguarde completar. Ignore avisos de peer deps do Next.js 15 com React 19 — são esperados.

---

### PASSO 3 — Criar banco de dados PostgreSQL

Execute no psql ou pgAdmin como superusuário (postgres):

```sql
CREATE USER datahub WITH PASSWORD 'datahub_secret';
CREATE DATABASE datahub OWNER datahub;
GRANT ALL PRIVILEGES ON DATABASE datahub TO datahub;
```

Via linha de comando (ajuste a senha do postgres se necessário):

```powershell
psql -U postgres -c "CREATE USER datahub WITH PASSWORD 'datahub_secret';"
psql -U postgres -c "CREATE DATABASE datahub OWNER datahub;"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE datahub TO datahub;"
```

---

### PASSO 4 — Criar arquivo de variáveis de ambiente da API

Crie o arquivo `apps\api\.env` com o seguinte conteúdo:

```env
NODE_ENV=development
PORT=4000

DATABASE_URL=postgresql://datahub:datahub_secret@localhost:5432/datahub
REDIS_URL=redis://localhost:6379

JWT_SECRET=ifal-datahub-dev-jwt-secret-minimo-32-caracteres-aqui
JWT_REFRESH_SECRET=ifal-datahub-dev-refresh-secret-diferente-32-chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

DEFAULT_LAT=-9.665900
DEFAULT_LNG=-35.735100

OPEN_METEO_BASE_URL=https://api.open-meteo.com/v1
OPENAQ_BASE_URL=https://api.openaq.org/v3
OPENAQ_API_KEY=
INMET_BASE_URL=https://apitempo.inmet.gov.br
IBGE_BASE_URL=https://servicodados.ibge.gov.br/api/v1
NOMINATIM_BASE_URL=https://nominatim.openstreetmap.org
NOMINATIM_USER_AGENT=ifal-datahub/1.0 (admin@ifal.edu.br)
ANA_BASE_URL=https://telemetriaws1.ana.gov.br
WAZE_API_KEY=
IQAIR_API_KEY=

THROTTLE_TTL_SEC=60
THROTTLE_LIMIT=120

VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_CONTACT=mailto:admin@ifal.edu.br
```

Via PowerShell (alternativa rápida):

```powershell
Copy-Item "apps\api\.env.example" "apps\api\.env"
```

Depois edite `apps\api\.env` e altere `JWT_SECRET` e `JWT_REFRESH_SECRET` para strings com pelo menos 32 caracteres.

---

### PASSO 5 — Criar arquivo de variáveis de ambiente do frontend

```powershell
@"
NEXT_PUBLIC_APP_NAME=IFAL DataHub
NEXT_PUBLIC_APP_VERSION=1.0.0
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
"@ | Out-File -FilePath "apps\web\.env.local" -Encoding UTF8
```

---

### PASSO 6 — Gerar o Prisma client

**CRÍTICO: este passo precisa rodar ANTES do build. Sem ele, a API não compila.**

```powershell
cd apps\api
pnpm prisma generate
cd ..\..
```

Saída esperada: `✔ Generated Prisma Client`

Se falhar com erro de binário/checksum, tente:

```powershell
cd apps\api
$env:PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING = "1"
pnpm prisma generate
cd ..\..
```

---

### PASSO 7 — Rodar migrations do banco

```powershell
cd apps\api
pnpm prisma migrate deploy
cd ..\..
```

Saída esperada: `All migrations have been successfully applied.`

Se o banco estiver vazio e for a primeira vez, todas as migrations serão aplicadas.

**Atenção:** se aparecer erro `P3009` (migration conflitante), rode:

```powershell
cd apps\api
pnpm prisma migrate reset --force
cd ..\..
```

---

### PASSO 8 — Rodar seed (dados iniciais)

```powershell
cd apps\api
npx ts-node prisma/seed.ts
cd ..\..
```

Saída esperada:
```
🌱 Iniciando seed...
  ✓ 9 fontes de dados inseridas
  ✓ Usuário admin criado: admin@ifal.edu.br / datahub@2026
✅ Seed concluído!
```

Se der erro `Cannot find module 'ts-node'`, instale globalmente:

```powershell
npm install -g ts-node
```

---

### PASSO 9 — Iniciar a API (Terminal 1)

Abra um terminal PowerShell dedicado para a API:

```powershell
cd "C:\Users\danie\Meus_Arquivos\steam verde\ifal-datahub"
pnpm dev:api
```

Aguarde até aparecer:

```
[Bootstrap] IFAL DataHub API → http://0.0.0.0:4000
[Bootstrap] Swagger UI → http://localhost:4000/api/docs
```

**Não feche este terminal.**

---

### PASSO 10 — Iniciar o Frontend (Terminal 2)

Abra um **segundo** terminal PowerShell:

```powershell
cd "C:\Users\danie\Meus_Arquivos\steam verde\ifal-datahub"
pnpm dev:web
```

Aguarde até aparecer:

```
▲ Next.js 15.x.x
- Local: http://localhost:3000
```

---

### PASSO 11 — Verificar que tudo está funcionando

```powershell
# Health check da API
curl http://localhost:4000/health

# Resposta esperada:
# {"data":{"status":"ok","services":{"database":"ok","cache":"ok"},...}}
```

Acesse no navegador:

| URL | O que é |
|-----|---------|
| `http://localhost:3000` | Dashboard (frontend) |
| `http://localhost:4000/health` | Health check da API |
| `http://localhost:4000/api/docs` | Swagger/OpenAPI |

**Login:** `admin@ifal.edu.br` / `datahub@2026`

---

## Erros comuns e soluções

### `Cannot find module '@prisma/client'`
O Prisma client não foi gerado. Rode o Passo 6 novamente:
```powershell
cd apps\api && pnpm prisma generate && cd ..\..
```

### `P1001: Can't reach database server`
PostgreSQL não está rodando. Verifique em `services.msc` se o serviço `postgresql-x64-16` está ativo.

### `ECONNREFUSED 127.0.0.1:6379`
Redis não está rodando. Verifique em `services.msc` se o serviço `Memurai` está ativo.

### `address already in use 0.0.0.0:4000`
Outra instância da API já está rodando. Encerre com:
```powershell
netstat -ano | findstr :4000
taskkill /PID <numero_do_PID> /F
```

### `Invalid environment variables` ao iniciar a API
`JWT_SECRET` ou `JWT_REFRESH_SECRET` têm menos de 32 caracteres. Edite `apps\api\.env`.

### `nest: command not found` ou `nest build` falha
O NestJS CLI não está instalado globalmente. Rode:
```powershell
npm install -g @nestjs/cli
```

### Turbo não encontrado ao rodar `pnpm dev`
Turbo não está instalado. Rode:
```powershell
pnpm install --no-frozen-lockfile
```

---

## Alternativa: rodar os dois separadamente sem Turbo

Se `pnpm dev` falhar por qualquer motivo, rode em terminais separados:

**Terminal 1 (API):**
```powershell
cd "C:\Users\danie\Meus_Arquivos\steam verde\ifal-datahub\apps\api"
pnpm dev
```

**Terminal 2 (Web):**
```powershell
cd "C:\Users\danie\Meus_Arquivos\steam verde\ifal-datahub\apps\web"
pnpm dev
```

---

## Ordem de verificação rápida se algo não funcionar

1. PostgreSQL está rodando? → `pg_isready -U postgres`
2. Redis está respondendo? → `redis-cli ping` (deve retornar `PONG`)
3. `apps\api\.env` existe com JWT_SECRET >= 32 chars?
4. `pnpm prisma generate` foi executado dentro de `apps\api`?
5. `pnpm prisma migrate deploy` aplicou as migrations?
6. Seed rodou? → verifique se a tabela `users` tem registros
