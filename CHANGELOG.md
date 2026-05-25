# Changelog

Todas as mudanças notáveis deste projeto são documentadas aqui, seguindo o padrão
[Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e
[Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Não publicado]

### Adicionado

- Implementação inicial: Next.js 16 + Prisma + SQLite + Tailwind 4 + shadcn/ui.
- Autenticação single-user com bcrypt + JWT (HS256, cookie httpOnly).
- Rate-limit in-memory em `/api/auth/login` e `/api/auth/setup`.
- Modelo de dados com `Configuracoes`, `RegistroDia`, `LancamentoSaldo`, `AuditLog`.
- Funções puras de cálculo em `src/lib/calculo.ts` (FIXO, DINAMICO, SEM_ALMOCO, virada de meia-noite, multiplicadores).
- Ledger imutável de `LancamentoSaldo` com reconciliação atômica em `prisma.$transaction`.
- Dashboard com saldo atual, saldo do mês, maior crédito/débito, gráfico Recharts (90 dias).
- Histórico paginado com filtro por ano/mês/tag e exportação CSV.
- Página de configurações com alteração de jornada padrão, fuso, senha, ajuste manual e backup JSON.
- PWA com Serwist (manifest + service worker, ícones 192/512).
- Security headers em `next.config.ts` (HSTS, CSP, X-Frame-Options DENY).
- Tema claro/escuro via `next-themes`.
- 83 testes Vitest cobrindo cálculo, formatação, time e reconciliação de ledger.
- CI via GitHub Actions (matriz Node 20 + 22).
- Scripts `scripts/install.sh` e `scripts/update.sh`.
- `AGENT.md` como fonte única de regras com redirecionamento de `CLAUDE.md` e `GEMINI.md`.
