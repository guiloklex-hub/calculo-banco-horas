# Banco de Horas Pessoal

> Sistema **self-hosted, single-user** para acompanhar seu banco de horas com precisão de minutos inteiros. Construído em Next.js 16 + Prisma + SQLite.

[![CI](https://github.com/guiloklex-hub/calculo-banco-horas/actions/workflows/ci.yml/badge.svg)](https://github.com/guiloklex-hub/calculo-banco-horas/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%E2%89%A520-43853d)](.nvmrc)

---

## Por que existe

Você quer **registrar suas jornadas diárias** e ter **um saldo confiável** sem depender de uma planilha frágil ou de um SaaS que pode sumir. Este projeto resolve isso:

- **Roda na sua máquina.** Banco SQLite local, dados nunca saem dali.
- **Precisão de minutos inteiros.** Sem erros de ponto flutuante em horas.
- **Ledger imutável.** Cada movimento gera um lançamento auditado — você sempre pode reconciliar.
- **Saldo inicial configurável.** Começa com +100h (6000 min) por padrão, gravado como ajuste.
- **PWA instalável.** Funciona como app no Chrome/Edge/Safari.

---

## Funcionalidades

- **Dashboard:** saldo atual destacado, saldo do mês, maior crédito/débito, gráfico dos últimos 90 dias, últimos 10 registros editáveis.
- **Registro flexível:** jornada cruzando meia-noite, almoço fixo (duração) ou dinâmico (entrada/saída), feriado/FDS com multiplicador 1.5× ou 2.0×.
- **Histórico:** filtro por ano, mês, tag; paginação; **exportação CSV** com encoding UTF-8 BOM.
- **Predição amigável:** card "tendência da semana" calcula média de saldo dos últimos 5 dias úteis e sugere quantas horas você precisa para zerar.
- **Tema claro/escuro:** respeitando `prefers-color-scheme`.
- **PWA:** manifesto + service worker (Serwist). Cache `NetworkOnly` para rotas autenticadas — não vaza dados após logout.
- **Backup local:** botão "Exportar tudo" gera JSON; "Importar" valida via Zod, mostra pré-visualização e pede confirmação antes de substituir.
- **Auditoria automática:** toda criação/edição/exclusão grava entrada em `AuditLog`.
- **Centro de Ajuda interativo (`/ajuda`):** tour guiado em 5 passos, **laboratório de cálculo** ao vivo (você manipula entrada/saída/almoço/multiplicador e vê a fórmula se desdobrando em cascata), grid de funcionalidades expansíveis, glossário e FAQ — com busca global (Ctrl+K).

---

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router, RSC) |
| UI | Tailwind CSS 4 + shadcn/ui |
| Banco | SQLite + Prisma 6 |
| Auth | JWT HS256 (`jose`) + bcryptjs (cost 12) + cookie httpOnly |
| Validação | Zod 4 |
| Datas | date-fns + date-fns-tz (`America/Sao_Paulo`) |
| Logger | pino (+ pino-pretty em dev) |
| PWA | Serwist 9 |
| Testes | Vitest + Testing Library + happy-dom |
| Lint/format | Biome 2 (substitui ESLint+Prettier) |
| Gráficos | Recharts |

---

## Pré-requisitos

- **Node.js ≥ 20** (testado em 20 e 22).
- **npm** (vem com Node).
- **git**, **openssl** (para gerar o JWT_SECRET no install).
- Linux/macOS/WSL — Windows funciona, mas os scripts shell exigem bash (use WSL/Git Bash).

---

## Quickstart (5 comandos)

```bash
git clone https://github.com/guiloklex-hub/calculo-banco-horas.git
cd calculo-banco-horas
bash scripts/install.sh
npm start
# → abra http://localhost:3011/setup
```

Pronto. Na primeira execução, `/setup` pede você definir uma senha (≥ 8 caracteres). Depois disso, todo acesso passa por `/login`.

---

## Instalação detalhada (manual)

Se preferir não usar o `install.sh`:

```bash
# 1. instalar dependências
npm ci

# 2. criar .env (copie do exemplo e edite)
cp .env.example .env
# Gere o JWT_SECRET:
echo "JWT_SECRET=\"$(openssl rand -hex 32)\"" >> .env
# Reduza a permissão:
chmod 600 .env

# 3. preparar o banco
npx prisma db push
npm run db:seed

# 4. build + start
npm run build
npm start          # → http://localhost:3011
```

---

## Atualização

Quando o código ou o schema mudar, use:

```bash
bash scripts/update.sh
```

O script:
1. faz `git pull --ff-only`,
2. cria backup do `prisma/dev.db` em `prisma/backups/`,
3. roda `npm ci`,
4. aplica `npx prisma db push` (idempotente),
5. faz `npm run build`,
6. lembra você de reiniciar o processo.

---

## Configuração (variáveis de ambiente)

Tudo vai em `.env` na raiz. Veja `.env.example`.

| Variável | Default | O que faz |
|---|---|---|
| `DATABASE_URL` | `file:./prisma/dev.db?connection_limit=1&socket_timeout=10` | Caminho do SQLite. Um caminho relativo é resolvido a partir da pasta `prisma/` (como no Prisma 6), então o padrão abre `prisma/prisma/dev.db`. Os parâmetros de query são ignorados desde o Prisma 7. |
| `JWT_SECRET` | (vazio) | Segredo HS256 da sessão. **Gere com `openssl rand -hex 32`.** Trocar invalida sessões existentes. |
| `PORT` | `3011` | Porta HTTP. |
| `APP_ORIGIN` | `localhost:3011,127.0.0.1:3011` | Hosts permitidos em Server Actions (CSRF same-origin). |
| `NODE_ENV` | `production` | Ambiente. |
| `LOG_LEVEL` | `info` (prod) / `debug` (dev) | Nível do pino. |

---

## Como rodar em produção

O `install.sh` deixa tudo pronto para `npm start`. A partir daí você escolhe como manter o processo vivo:

### Opção 1 — Foreground (mais simples)

```bash
npm start
```

Bom para testar. Em terminal fechado o processo morre.

### Opção 2 — systemd (recomendado)

Crie `~/.config/systemd/user/banco-horas.service`:

```ini
[Unit]
Description=Banco de Horas
After=network.target

[Service]
Type=simple
WorkingDirectory=/caminho/para/calculo-banco-horas
ExecStart=/usr/bin/npm start
Restart=on-failure
Environment=NODE_ENV=production

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user enable --now banco-horas
journalctl --user -u banco-horas -f
```

### Opção 3 — PM2

```bash
npm install -g pm2
pm2 start npm --name banco-horas -- start
pm2 save
pm2 startup        # mostra o comando para auto-start no boot
```

---

## Backup e restauração

- **Exportar tudo:** vá em **Configurações → Backup → Exportar tudo (JSON)**. Salve esse arquivo onde quiser (Drive, Dropbox, etc.).
- **Restaurar:** vá em **Configurações → Backup → Importar backup**. O sistema mostra uma pré-visualização (`N registros / N lançamentos`) antes de substituir tudo. Operação confirmada via `confirm()` no browser.
- **Backup do .db:** o `scripts/update.sh` faz cópia automática em `prisma/backups/` antes de qualquer mudança de schema.

---

## Desenvolvimento

```bash
npm run dev               # dev server com Turbopack (porta 3011)
npm run lint              # Biome (lint + format)
npm run lint:fix          # auto-fix
npm run typecheck         # tsc --noEmit
npm run test              # Vitest watch
npm run test:run          # Vitest single run
npm run test:coverage     # cobertura (alvo ≥ 90% em lib/calculo.ts e lib/time.ts)
npm run db:studio         # GUI do Prisma
```

> O `dev` usa Turbopack para velocidade. O `build` usa webpack porque Serwist (PWA) ainda não suporta Turbopack. Em dev o service worker fica desabilitado — instale como PWA apenas em build de produção.

---

## Testes

83+ testes cobrindo cálculo de jornada (FIXO, DINAMICO, SEM_ALMOCO), virada de meia-noite, multiplicadores de feriado, reconciliação de ledger após edição retroativa e validações de entrada.

```bash
npm run test:run
```

---

## Arquitetura

Para regras de projeto, padrões de Server Action, segurança e estrutura de pastas, leia [`AGENT.md`](AGENT.md) — fonte única consumida também por Claude Code e Gemini via [`CLAUDE.md`](CLAUDE.md) e [`GEMINI.md`](GEMINI.md).

Pontos-chave:
- **Tudo em minutos inteiros** — sem float em horas.
- **Snapshot de jornada padrão:** mudar a jornada em Configurações só afeta registros **futuros**.
- **Ledger imutável + reconciliação atômica:** edição/exclusão de registro recalcula `saldoAposMin` de todos os lançamentos posteriores em uma única `prisma.$transaction`.
- **Saldo inicial é um lançamento:** `+6000 min` (configurável) gravado como `AJUSTE_INICIAL` no seed.

---

## Endpoints REST

| Método | Rota | Auth | O que faz |
|---|---|---|---|
| POST | `/api/auth/setup` | público (rate-limited) | Define a primeira senha. Disponível só se `senhaHash` for null. |
| POST | `/api/auth/login` | público (rate-limited) | Autentica e seta cookie de sessão. |
| POST | `/api/auth/logout` | sessão | Limpa cookie + audit log. |
| GET | `/api/health` | público | `{status, db, uptime}` — use em monitoramento. |
| GET | `/api/export/csv?ano=YYYY&mes=MM` | sessão | CSV dos registros (filtro opcional). |
| GET | `/api/backup/export` | sessão | JSON com tudo (config + registros + ledger). |
| POST | `/api/admin/reconciliar` | sessão | Recalcula o `saldoAposMin` do ledger inteiro. Idempotente. |

---

## Segurança

- Comparações de token/secret sempre via `crypto.timingSafeEqual`.
- Rate-limit in-memory em login e setup: 5 tentativas / IP / 15 min.
- Cookie `httpOnly`, `sameSite=strict`, `secure` em produção, expiração 7 dias.
- Security headers (HSTS, X-Frame-Options DENY, CSP estrito, Referrer-Policy) configurados em `next.config.ts`.
- bcryptjs com cost 12.
- Body de toda Server Action e Route Handler validado por Zod com limites explícitos.

Encontrou uma vulnerabilidade? Veja [`SECURITY.md`](SECURITY.md).

---

## Contribuindo

PRs são bem-vindas. Antes de abrir, leia [`CONTRIBUTING.md`](CONTRIBUTING.md) e o [`AGENT.md`](AGENT.md) (regras de projeto). Checklist obrigatório:

- [ ] `npm run typecheck` limpo
- [ ] `npm run lint` limpo
- [ ] `npm run test:run` passando
- [ ] `npm run build` finaliza
- [ ] CHANGELOG atualizado se for feature/fix

Use as [issue templates](.github/ISSUE_TEMPLATE/) para reportar bugs ou sugerir features.

---

## Licença

[MIT](LICENSE). Use à vontade, comercial ou pessoal.

---

## Limitações conscientes

- **SQLite single-writer:** suficiente para single-user. Para concorrência alta use Postgres (precisa adaptar o schema).
- **Rate-limit in-memory:** zera em cada restart. Aceitável single-user.
- **PWA cache em rotas autenticadas:** usa `NetworkOnly`. Logout chama `caches.delete()` em todos os caches do app.

---

## Histórico de versões

Ver [`CHANGELOG.md`](CHANGELOG.md).
