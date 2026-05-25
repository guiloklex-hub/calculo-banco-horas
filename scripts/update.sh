#!/usr/bin/env bash
# Atualiza uma instalação existente — Banco de Horas Pessoal
# Uso: bash scripts/update.sh
set -euo pipefail
IFS=$'\n\t'

readonly RESET='\033[0m'
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'

log()  { printf "${BLUE}[update]${RESET}  %s\n" "$*"; }
ok()   { printf "${GREEN}[ ok ]${RESET}    %s\n" "$*"; }
warn() { printf "${YELLOW}[warn]${RESET}   %s\n" "$*"; }
die()  { printf "${RED}[fail]${RESET}   %s\n" "$*" >&2; exit 1; }

# 1. Sanity check
[ -f "package.json" ] || die "Rode este script na raiz do projeto (onde está package.json)."
[ -f ".env" ] || die ".env não encontrado. Rode primeiro: bash scripts/install.sh"
command -v git >/dev/null || die "git não encontrado."

git rev-parse --show-toplevel >/dev/null 2>&1 || die "Não estou dentro de um repositório git."

# 2. Backup do DB
if [ -f "prisma/dev.db" ]; then
    mkdir -p prisma/backups
    STAMP=$(date +%Y%m%d-%H%M%S)
    BACKUP="prisma/backups/dev.db.${STAMP}"
    log "Fazendo backup de prisma/dev.db → ${BACKUP}"
    cp prisma/dev.db "${BACKUP}"
    ok "Backup criado"

    # Mantém apenas os 10 backups mais recentes
    ls -1t prisma/backups/dev.db.* 2>/dev/null | tail -n +11 | xargs -r rm -f
fi

# 3. Verifica estado do repo
if [ -n "$(git status --porcelain)" ]; then
    warn "Há mudanças locais não commitadas:"
    git status --short
    read -r -p "Continuar mesmo assim? [y/N] " RESP
    case "${RESP}" in
        y|Y|yes) ;;
        *) die "Cancelado pelo usuário." ;;
    esac
fi

# 4. Pull
log "Atualizando do remote (git pull --ff-only)..."
git pull --ff-only
ok "Pull concluído"

# 5. Dependências
log "Reinstalando dependências (npm ci)..."
npm ci
ok "Dependências atualizadas"

# 6. Schema do banco (idempotente)
log "Aplicando schema mais recente (prisma db push)..."
npx prisma generate
npx prisma db push --skip-generate
ok "Schema sincronizado"

# 7. Build
log "Rebuildando a aplicação..."
npm run build
ok "Build pronto"

cat <<MSG

${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}
${GREEN}  Atualização concluída.${RESET}
${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}

Reinicie o processo:
  - foreground:  ${BLUE}npm start${RESET}
  - systemd:     ${BLUE}systemctl --user restart banco-horas${RESET}
  - pm2:         ${BLUE}pm2 restart banco-horas${RESET}

MSG
