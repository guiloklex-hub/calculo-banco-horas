# Changelog

Todas as mudanças notáveis deste projeto são documentadas aqui, seguindo o padrão
[Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e
[Semantic Versioning](https://semver.org/lang/pt-BR/).

## [Não publicado]

### Adicionado — Centro de Ajuda interativo

- **Nova rota `/ajuda`** com hero animado (gradiente em movimento), busca global com atalho `Ctrl+K`, e cinco seções em abas: **Tour guiado** (5 passos com progress bar), **Funcionalidades** (grid de cards expansíveis cobrindo registro de jornada, tipos de almoço, multiplicador, ledger, reconciliação, backup, etc.), **Laboratório de cálculo** (calculadora ao vivo que reusa `calcularJornada` de `src/lib/calculo.ts` e exibe a fórmula em cascata animada), **Glossário** (chips clicáveis com definições e exemplos) e **FAQ** (8 perguntas frequentes).
- **Anti-zoom iOS e touch-friendly:** inputs com `text-base sm:text-sm`, botões `h-11 sm:h-10`. Mobile-first em 375px.
- **Acessibilidade:** respeita `prefers-reduced-motion`, foco visível, `aria-expanded`/`aria-current` corretos.
- **Sem novas dependências.** Animações via CSS/Tailwind puros (`@keyframes` em `globals.css`, accordion via `grid-template-rows: 0fr → 1fr`).
- **Link "Ajuda" adicionado** no drawer mobile e na nav desktop (`dashboard-nav.tsx`).

### Adicionado — Exportação Avançada

- **Nova rota `/api/export/xlsx`**: Gera planilhas Excel estruturadas e estilizadas para uso em RH, incluindo resumo de totais no período.
- **Nova rota `/api/export/pdf`**: Gera relatórios em PDF elegantes e formatados em modo paisagem, prontos para impressão ou envio.
- O botão de exportar no Histórico agora disponibiliza as três opções em um layout responsivo (`CSV`, `Excel`, `PDF`).

### Corrigido — Bugs de domínio (ledger e cálculo)

- **Ledger inconsistente entre create e edit/delete:** `criarRegistro` e `criarAjusteManual` agora chamam `reconciliarLedgerCompleto(tx)` ao final da transação, igualando o comportamento de `editarRegistro`/`excluirRegistro`. Antes, lançamentos inseridos com `criadoEm` fora de ordem podiam deixar saldos errados.
- **Race condition em criação duplicada:** erro `P2002` (UNIQUE constraint do campo `data`) agora é mapeado para `DATA_DUPLICADA` no service, com mensagem amigável em vez de "Erro inesperado".
- **Jornada de 0 minutos aceita silenciosamente:** `calcularDuracaoBrutaMin` agora lança quando entrada == saída — evita registro de "trabalhei 0 min" por erro de digitação.
- **Type assertion frágil em catch blocks:** substituído `err as { code?: string; message?: string }` por helper `getErrorInfo()` em `src/lib/utils.ts` com narrowing seguro.

### Adicionado — Schema

- **Campo `ordem Int @unique`** em `LancamentoSaldo`: ordenação monotônica determinística do ledger. Atribuído sequencialmente pelo service dentro da transação. Resolve a inconsistência da função pura `reconciliarLedger`, que já esperava o campo.
- **Index `@@index([ordem])`** para reconciliação rápida.

### Corrigido — Segurança

- **Login não diferencia mais "senha não configurada" de "senha incorreta":** ambas retornam 401 "Credenciais inválidas". Adicionado `DUMMY_HASH` para equalizar timing quando setup está ausente (fechamento de timing oracle).
- **Setup retorna mensagem genérica** "Operação não permitida" (400) em vez de "Senha já configurada. Use /login." (409) — reduz enumeração de estado.
- **Logout exige sessão e tem rate-limit** (10/min por IP); requisições sem cookie válido retornam sucesso idempotente sem registrar audit.
- **Middleware falha-fast** se `JWT_SECRET` estiver ausente/curto (`< 32 chars`), em vez de redirecionar em loop.
- **Audit captura User-Agent** (truncado a 256 chars) em login, setup, logout.
- **Rate-limit em exports:** `/api/export/csv` (5/min) e `/api/backup/export` (3/min) por IP.

### Adicionado — UX

- **FAB "Registrar jornada agora"** (botão flutuante) no dashboard com saída prefilled = horário atual.
- **"Duplicar último"** no header do dashboard: abre dialog com os campos do último registro e data = hoje.
- **Card "Meta da semana"** com barra de progresso e saldo da semana corrente (segunda a domingo).
- **Health check rico** em `/api/health`: latência DB, contagem de registros/lançamentos, versão, uso de memória, header `X-Response-Time`.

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
