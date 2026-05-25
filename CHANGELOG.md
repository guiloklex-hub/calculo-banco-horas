# Changelog

Todas as mudanças notáveis deste projeto são documentadas aqui, seguindo o padrão
[Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e
[Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Não publicado]

### Mobile UX

- **Dialog responsivo:** `inset-x-4` em mobile (16px margem lateral fixa), centralizado em `sm+`; resolve overflow horizontal que cortava texto e labels.
- **Navegação mobile:** novo componente `DashboardNav` com drawer hamburguer (`Sheet`) em `< sm`, nav inline em `sm+`. Logo compactado para ícone em mobile. Resolve a quebra de "Banco de Horas" em 3 linhas.
- **Tabela de registros:** layout dual — card-list vertical em `< md`, tabela em `md+`. Elimina scroll horizontal em mobile.
- **Cards de métricas:** título com `truncate`, ícone com `shrink-0`, valor `text-xl sm:text-2xl`. Mensagem amigável "Sem dados este mês" quando vazio (em vez de "—").
- **Saldo destaque:** `text-4xl sm:text-5xl` para caber bem em viewports estreitos.
- **Touch targets:** Buttons `h-11 sm:h-10` (44px mobile, 40px desktop) — atende Apple HIG/Material Design.
- **Anti-zoom iOS:** Input e SelectTrigger usam `text-base sm:text-sm` — previne zoom automático ao focar input.
- **Safe-area:** `globals.css` respeita `env(safe-area-inset-bottom)` e desabilita `-webkit-text-size-adjust`.
- **Histórico:** botão "Exportar CSV" `w-full sm:w-auto`, paginação com `flex-wrap`.
- **RegistroForm:** grids com `gap-3` em vez de `gap-4` — menos apertado em mobile.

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
