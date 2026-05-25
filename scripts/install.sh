#!/usr/bin/env bash
# Install from-scratch — Banco de Horas Pessoal
# Uso: bash scripts/install.sh
set -euo pipefail
IFS=$'\n\t'

readonly RESET='\033[0m'
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'

log()  { printf "${BLUE}[install]${RESET} %s\n" "$*"; }
ok()   { printf "${GREEN}[ ok ]${RESET}   %s\n" "$*"; }
warn() { printf "${YELLOW}[warn]${RESET}  %s\n" "$*"; }
die()  { printf "${RED}[fail]${RESET}  %s\n" "$*" >&2; exit 1; }

# 1. Verifica que estamos na raiz do projeto
[ -f "package.json" ] || die "Rode este script na raiz do projeto (onde está package.json)."

# 2. Verifica pré-requisitos
command -v node >/dev/null  || die "Node.js não encontrado. Instale Node 20+."
command -v npm  >/dev/null  || die "npm não encontrado."
command -v git  >/dev/null  || die "git não encontrado."
command -v openssl >/dev/null || die "openssl não encontrado (precisa para gerar JWT_SECRET)."

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 20 ]; then
    die "Node $NODE_MAJOR detectado. Mínimo: Node 20."
fi
ok "Pré-requisitos: Node $(node -v), npm $(npm -v)"

# 3. .env — gera se não existir
if [ -f ".env" ]; then
    warn "Arquivo .env já existe — não vou sobrescrever."
    warn "Para reinstalar do zero, apague .env e prisma/dev.db antes."
    warn "Para atualizar uma instalação existente, use: bash scripts/update.sh"
else
    log "Gerando .env a partir de .env.example..."
    cp .env.example .env
    JWT_SECRET=$(openssl rand -hex 32)
    # Substitui o placeholder JWT_SECRET=""
    # Usa delim '|' para evitar conflito com / do regex
    sed -i.bak "s|^JWT_SECRET=.*|JWT_SECRET=\"${JWT_SECRET}\"|" .env
    rm -f .env.bak
    chmod 600 .env
    ok ".env gerado com JWT_SECRET aleatório (chmod 600)"
fi

# 4. Instalar dependências
log "Instalando dependências (npm ci)..."
if [ -f "package-lock.json" ]; then
    npm ci
else
    npm install
fi
ok "Dependências instaladas"

# 5. Prisma
log "Gerando Prisma Client..."
npx prisma generate
ok "Prisma Client gerado"

log "Aplicando schema ao SQLite..."
npx prisma db push --skip-generate
ok "Schema aplicado"

# 6. Seed (idempotente)
log "Rodando seed (Configuracoes singleton + AJUSTE_INICIAL se necessário)..."
npm run db:seed
ok "Seed concluído"

# 7. Build
log "Buildando a aplicação (pode demorar alguns minutos)..."
npm run build
ok "Build pronto"

# 8. Finalização
cat <<MSG

${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}
${GREEN}  Instalação concluída.${RESET}
${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}

Próximos passos:
  1. Iniciar o servidor:
     ${BLUE}npm start${RESET}                  (foreground, porta 3011)

  2. No primeiro acesso, abra:
     ${BLUE}http://localhost:3011/setup${RESET}
     e defina sua senha de acesso.

Para rodar como daemon (systemd ou PM2), veja a seção
"Como rodar em produção" no README.

Para atualizar futuramente, use:
  ${BLUE}bash scripts/update.sh${RESET}

MSG
