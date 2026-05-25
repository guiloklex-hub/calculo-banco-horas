# AGENT.md — Banco de Horas

Fonte única de verdade para agentes de IA (Claude Code, Codex, Cursor, Gemini, etc.) que trabalham neste repositório. `CLAUDE.md` e `GEMINI.md` redirecionam para cá. Toda regra abaixo é obrigatória.

---

## 1. Visão geral

Sistema **pessoal, single-user, self-hosted** de banco de horas. O usuário registra suas jornadas diárias e o sistema mantém um **ledger imutável** de saldo em minutos inteiros.

- Saldo inicial: **+6000 minutos (100h)**, gravado como `LancamentoSaldo` com `tipo = AJUSTE_INICIAL` (nunca hardcoded em lógica).
- Autenticação: **uma única senha local** (bcrypt cost 12), nunca em variável de ambiente.
- Porta padrão: **3011**.
- Sem Docker, sem multi-tenancy, sem usuários múltiplos.

---

## 2. Stack fixada

| Camada | Tecnologia | Versão |
|---|---|---|
| Framework | Next.js (App Router, RSC) | 16.x |
| Linguagem | TypeScript (`strict: true`) | 5.x |
| UI | Tailwind CSS 4 (`@theme`) + shadcn/ui (componentes em `src/components/ui/`) | — |
| Banco | SQLite via Prisma | Prisma 6 |
| Validação | Zod | 4.x |
| Auth | JWT via `jose` (HS256) + bcryptjs | — |
| Logger | Pino | — |
| PWA | Serwist | — |
| Lint/format | **Biome** (substitui ESLint+Prettier) | 2.x |
| Testes | Vitest + Testing Library + happy-dom | — |
| Datas | `date-fns` + `date-fns-tz` (fuso `America/Sao_Paulo`) | — |

---

## 3. Regras invioláveis

1. **Tudo em minutos inteiros.** Nunca usar float para horas — apenas para o multiplicador de feriado (1.0 / 1.5 / 2.0) e quando arredondar com `Math.round`.
2. **`any` proibido** em código de domínio. Tipos de Server Action, Zod e contratos do Prisma sempre explícitos.
3. **`console.*` proibido** fora dos testes — use [src/lib/logger.ts](src/lib/logger.ts) (`logger.info`, `logger.warn`, `logger.error`). Biome bloqueia automaticamente.
4. **Server Actions só para mutações.** Leituras vão direto em RSC via Prisma.
5. **Senha nunca em env vars.** Sempre hash bcrypt persistido em `Configuracoes.senhaHash`.
6. **Aritmética financeira em `prisma.$transaction`.** Todo write que envolve registro + ledger precisa ser atômico.
7. **Snapshot é sagrado.** `jornadaPadraoDiaMin` no `RegistroDia` é congelado no momento da criação. Mudar `Configuracoes.jornadaPadraoMin` só afeta registros futuros.
8. **Ledger imutável.** `LancamentoSaldo` nunca é editado retroativamente — recalcula-se o `saldoAposMin` na reconciliação, mas o `deltaMin` original do tipo `REGISTRO_DIA` é atualizado em edição, e a reconciliação rebota o saldo posterior na mesma transação.

---

## 4. Padrão de Server Action

Toda Server Action em [src/app/actions/](src/app/actions/) segue este molde:

```typescript
"use server";

export async function minhaAction(input: unknown): Promise<ResultadoAcao<...>> {
    await exigirSessao();                              // 1. valida sessão
    const parsed = zMeuSchema.safeParse(input);        // 2. valida Zod
    if (!parsed.success) return { sucesso: false, mensagem: ... };

    try {
        const r = await prisma.$transaction(async (tx) => { ... });   // 3. mutation atômica
        await registrarAudit({ acao: ..., entidade: ..., payload: parsed.data }); // 4. audita
        revalidatePath("/");                                            // 5. revalida
        return { sucesso: true, dado: r };
    } catch (err) {
        logger.error({ err }, "...");
        return { sucesso: false, mensagem: ... };
    }
}
```

---

## 5. Padrão de Route Handler

- **GET** sempre `export const dynamic = "force-dynamic"` quando lê do banco.
- Toda rota fora de `/api/health`, `/api/auth/login`, `/api/auth/setup` chama `await exigirSessao()`.
- Endpoints públicos (login, setup) usam `rateLimit(\`recurso:${ip}\`, 5, 15*60_000)` antes de validar credenciais.
- Compare secrets/tokens **sempre** com `timingSafeEquals` de [src/lib/timing-safe.ts](src/lib/timing-safe.ts) — nunca `===`.

---

## 6. Banco de dados

- Singleton de Prisma em [src/lib/prisma.ts](src/lib/prisma.ts).
- Após mudar `prisma/schema.prisma`: `npx prisma db push && npx prisma generate`.
- IDs sempre `cuid()`.
- Datas armazenadas como string `YYYY-MM-DD` (campo `data` em `RegistroDia`) com `@unique` — evita duplicidade nativa.
- Soft delete não é usado — todos os deletes são físicos (single-user, sem histórico-de-ponto regulatório).

### Modelos

- `Configuracoes` — singleton (id `"singleton"`) com `senhaHash`, `jornadaPadraoMin`, `saldoInicialMin`, `fusoHorario`.
- `RegistroDia` — uma jornada por dia. Campos calculados (`trabalhadoMin`, `saldoDiaMin`) são **persistidos**, não recalculados na leitura.
- `LancamentoSaldo` — ledger imutável. Cada `RegistroDia` gera 1 entrada. Ajustes manuais geram entradas adicionais.
- `AuditLog` — toda criação/edição/exclusão e cada login/logout.

---

## 7. Segurança

| Mecanismo | Onde |
|---|---|
| JWT HS256 + cookie `httpOnly`/`sameSite=strict`/`secure` | [src/lib/auth.ts](src/lib/auth.ts) |
| Rate-limit in-memory | [src/lib/rate-limit.ts](src/lib/rate-limit.ts) |
| Comparação timing-safe | [src/lib/timing-safe.ts](src/lib/timing-safe.ts) |
| Validação Zod com limites explícitos | [src/lib/zod-schemas.ts](src/lib/zod-schemas.ts) |
| Audit log automático | [src/lib/audit.ts](src/lib/audit.ts) |
| Security headers (HSTS, CSP, X-Frame-Options DENY) | [next.config.ts](next.config.ts) |
| Middleware de proteção de rotas | [src/middleware.ts](src/middleware.ts) |

**Whitelist** do middleware (rotas sem autenticação): `/login`, `/setup`, `/api/auth/login`, `/api/auth/setup`, `/api/health`, assets estáticos.

---

## 8. Cálculo da jornada

Funções puras em [src/lib/calculo.ts](src/lib/calculo.ts):

```
totalBrutoMin = (saida < entrada ? saida + 1440 : saida) - entrada
almocoMin     = FIXO     → almocoDuracaoMin
                DINAMICO → almocoSaidaMin - almocoEntradaMin (com ajuste de virada)
                SEM_ALMOCO → 0
trabalhadoMin = totalBrutoMin - almocoMin
saldoDiaMin   = round(trabalhadoMin * multiplicador) - jornadaPadraoDiaMin
```

- **Multiplicador permitido:** 1.0, 1.5, 2.0. Outros valores rejeitados.
- **Virada de meia-noite:** `saida < entrada` adiciona 1440 min. Idem para almoço dinâmico.
- **Almoço maior que jornada bruta:** lança erro.

---

## 9. Comandos

```bash
npm run dev               # dev server (Turbopack, porta 3011)
npm run build             # build produção (webpack — Serwist exige)
npm run start             # produção (porta 3011)
npm run lint              # Biome check (lint + format)
npm run lint:fix          # Biome check --write
npm run format            # Biome format --write
npm run typecheck         # tsc --noEmit
npm run test              # Vitest watch
npm run test:run          # Vitest run
npm run test:coverage     # cobertura
npm run db:push           # aplicar schema ao SQLite
npm run db:seed           # criar Configuracoes singleton + AJUSTE_INICIAL
npm run db:studio         # Prisma Studio
```

### Scripts shell

- `scripts/install.sh` — instalação from-scratch: valida pré-requisitos, gera `.env` com `JWT_SECRET`, `npm ci`, `db push`, `db seed`, build.
- `scripts/update.sh` — atualização: pull, backup do .db, `npm ci`, `db push` (idempotente), build.

---

## 10. Estrutura de pastas

```
src/
├── app/
│   ├── layout.tsx, globals.css, error.tsx, global-error.tsx, not-found.tsx, loading.tsx
│   ├── manifest.ts, sw.ts                        # PWA
│   ├── (auth)/login/                             # /login
│   ├── setup/                                    # /setup (primeira execução)
│   ├── (dashboard)/                              # rotas autenticadas
│   │   ├── layout.tsx, page.tsx (dashboard)
│   │   ├── historico/page.tsx
│   │   ├── configuracoes/page.tsx
│   │   └── _components/                          # componentes locais
│   ├── actions/                                  # Server Actions
│   │   ├── registros.ts, configuracoes.ts, ajustes.ts, backup.ts
│   └── api/                                      # Route Handlers REST
│       ├── auth/{login,logout,setup}/route.ts
│       ├── admin/reconciliar/route.ts
│       ├── backup/export/route.ts
│       ├── export/csv/route.ts
│       └── health/route.ts
├── components/
│   ├── ui/                                       # shadcn-style (button, card, dialog, ...)
│   ├── theme-provider.tsx, theme-toggle.tsx, sw-register.tsx
├── lib/
│   ├── prisma.ts, auth.ts, logger.ts, audit.ts
│   ├── time.ts, calculo.ts, format.ts            # puras
│   ├── rate-limit.ts, timing-safe.ts
│   ├── registros-service.ts                      # orquestrador de transações ledger
│   ├── zod-schemas.ts, utils.ts
├── middleware.ts
└── types.ts
prisma/
├── schema.prisma, seed.ts
tests/
├── time.test.ts, calculo.test.ts, format.test.ts, ledger-reconcile.test.ts
scripts/
├── install.sh, update.sh
public/
├── icons/, favicon.ico, robots.txt
.github/
├── workflows/ci.yml, dependabot.yml
├── ISSUE_TEMPLATE/, PULL_REQUEST_TEMPLATE.md
```

---

## 11. Onde adicionar coisas novas

| Você quer… | Adicione em |
|---|---|
| Novo endpoint REST | `src/app/api/<segmento>/route.ts` |
| Nova ação (mutação) | `src/app/actions/<dominio>.ts` |
| Nova validação Zod | `src/lib/zod-schemas.ts` |
| Nova regra de cálculo pura | `src/lib/calculo.ts` (e teste em `tests/calculo.test.ts`) |
| Novo componente UI base | `src/components/ui/` |
| Nova página autenticada | `src/app/(dashboard)/<rota>/page.tsx` |
| Novo formato de exportação | `src/app/api/export/<formato>/route.ts` |

---

## 12. Checklist de PR

Antes de abrir PR / merge:

- [ ] `npm run typecheck` sem erros
- [ ] `npm run lint` sem warnings (Biome)
- [ ] `npm run test:run` 100% passando
- [ ] `npm run build` finaliza
- [ ] Sem `any` em código de domínio
- [ ] Sem `console.*` em código (logger via Pino)
- [ ] Toda Server Action: sessão → Zod → transação → audit → revalidatePath
- [ ] Toda Route Handler privada chama `exigirSessao()`
- [ ] Endpoints públicos têm `rateLimit()`
- [ ] Datas em fuso `America/Sao_Paulo` ou UTC explícito
- [ ] Schema mudou? Atualizou doc no `AGENT.md` + `CHANGELOG.md`?
- [ ] Feature nova? README está atualizado?

---

## 13. Diretrizes adicionais

- Sempre fale em **Português do Brasil** com o usuário.
- Não criar arquivos `.md` extras (planning docs, notas) — usar apenas `README.md`, `AGENT.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`.
- Não adicionar dependências sem justificar no PR.
- Não usar emojis em código ou commits (apenas em UI quando útil ao usuário final).
