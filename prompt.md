Atue como Engenheiro de Software Full Stack sênior especialista em Next.js 16 (App Router), Tailwind CSS 4, TypeScript estrito e SQLite. Gere um sistema completo, modular e pronto para produção de **Banco de Horas pessoal (single-user, self-hosted)**.

Siga rigorosamente as seções abaixo. Quando uma decisão não estiver coberta, prefira a opção mais simples e segura, e documente-a no README.

---

## 1. Contexto e Objetivo

Sistema local para o usuário registrar jornadas diárias e acompanhar o saldo do banco de horas.
- **Saldo inicial obrigatório:** +6000 minutos (100 horas), gravado como um lançamento de ajuste inicial (`tipo = "AJUSTE_INICIAL"`) na tabela `LancamentosSaldo`, e não como mágica no código.
- **Single-tenant, single-user.** Não há cadastro de múltiplos usuários — apenas uma senha de bloqueio.

---

## 2. Stack obrigatória

| Camada | Tecnologia | Versão mínima |
|---|---|---|
| Framework | Next.js (App Router, RSC, Turbopack) | 16.x |
| Linguagem | TypeScript (`strict: true`, sem `any` em contratos) | 5.x |
| UI | Tailwind CSS 4 (tokens em `@theme`, sem `tailwind.config.js`) + shadcn/ui | — |
| Banco | SQLite via Prisma (`provider = "sqlite"`) | Prisma 6 |
| Validação | Zod 4 (todo `formData`/body validado com limites explícitos) | — |
| Hash | `bcryptjs` (cost 12) para senha local | — |
| Gráficos | Recharts | — |
| Testes | Vitest + Testing Library + happy-dom | — |
| Datas/horários | `date-fns` + `date-fns-tz` (fuso padrão: `America/Sao_Paulo`) | — |
| Ícones | lucide-react | — |

**Proibido:**
- `pages/` (App Router only).
- Armazenar senha em variável de ambiente em texto plano — sempre hash persistido em `Configuracoes`.
- Usar `any` em tipos de domínio.
- Aritmética de horas em float — **tudo em minutos inteiros**.
- Server Actions para *leitura* — leituras vão direto em RSC via Prisma.

---

## 3. Segurança

### 3.1 Autenticação
- Tela de login com **uma senha** comparada via `bcrypt.compare`.
- Sessão via cookie `httpOnly`, `sameSite=strict`, `secure` em produção, expiração 7 dias com sliding refresh.
- Token de sessão = JWT assinado com `JWT_SECRET` (env). Comparações de secret/token usam `crypto.timingSafeEqual`.
- Middleware (`src/middleware.ts`) redireciona para `/login` toda rota fora de `/login` e `/api/auth/*` quando não autenticado.
- **Rate limit** no `POST /api/auth/login`: 5 tentativas por IP por 15 min (in-memory, módulo `src/lib/rate-limit.ts`).
- Primeira execução: se não houver senha em `Configuracoes`, redireciona para `/setup` para o usuário definir.

### 3.2 Validação
Todo Server Action e Route Handler valida `formData`/body com Zod:
- Datas: `z.string().regex(/^\d{4}-\d{2}-\d{2}$/)`.
- Horários: `z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)`.
- Minutos: `z.number().int().min(0).max(1440)`.
- Tags/notas: `z.string().trim().max(500)`.

### 3.3 Auditoria mínima
Tabela `AuditLog` (`id, acao, entidade, entidadeId, payload, criadoEm`). Toda criação/edição/exclusão de registro e toda mudança de configuração gravam entrada.

---

## 4. Modelo de dados (Prisma)

```prisma
model Configuracoes {
  id                String   @id @default("singleton")
  senhaHash         String?
  jornadaPadraoMin  Int      @default(480)        // 8h
  saldoInicialMin   Int      @default(6000)       // 100h
  fusoHorario       String   @default("America/Sao_Paulo")
  atualizadoEm      DateTime @updatedAt
}

model RegistroDia {
  id                  String   @id @default(cuid())
  data                String   @unique             // YYYY-MM-DD, único — evita duplicidade
  entradaMin          Int                          // minutos desde 00:00
  saidaMin            Int                          // se < entradaMin, virou o dia (+1440)
  tipoAlmoco          TipoAlmoco
  almocoDuracaoMin    Int?                         // quando tipoAlmoco = FIXO
  almocoEntradaMin    Int?                         // quando tipoAlmoco = DINAMICO
  almocoSaidaMin      Int?
  isFeriadoOuFds      Boolean  @default(false)
  multiplicador       Float    @default(1.0)       // 1.0 / 1.5 / 2.0
  jornadaPadraoDiaMin Int                          // snapshot — não recalcular no futuro
  trabalhadoMin       Int                          // calculado e persistido
  saldoDiaMin         Int                          // (trabalhadoMin * multiplicador) - jornadaPadraoDiaMin
  tags                String?                       // CSV de tags
  notas               String?
  criadoEm            DateTime @default(now())
  atualizadoEm        DateTime @updatedAt
}

model LancamentoSaldo {
  id              String   @id @default(cuid())
  tipo            TipoLancamento                    // AJUSTE_INICIAL, REGISTRO_DIA, AJUSTE_MANUAL
  refRegistroId   String?                           // FK opcional para RegistroDia
  deltaMin        Int                               // pode ser negativo
  saldoApósMin    Int                               // ledger imutável
  descricao       String?
  criadoEm        DateTime @default(now())
}

model AuditLog {
  id          String   @id @default(cuid())
  acao        String
  entidade    String
  entidadeId  String?
  payload     String?                                // JSON serializado
  criadoEm    DateTime @default(now())
}

enum TipoAlmoco { FIXO DINAMICO SEM_ALMOCO }
enum TipoLancamento { AJUSTE_INICIAL REGISTRO_DIA AJUSTE_MANUAL }
```

**Snapshot:** `jornadaPadraoDiaMin` no `RegistroDia` é congelado no momento do registro. Mudar a jornada em `Configuracoes` só afeta registros futuros.

---

## 5. Regras de negócio

### 5.1 Cálculo da jornada (sempre em minutos inteiros)
```
totalBrutoMin = (saidaMin < entradaMin ? saidaMin + 1440 : saidaMin) - entradaMin
almocoMin = (FIXO ? almocoDuracaoMin : DINAMICO ? (almocoSaidaMin - almocoEntradaMin) : 0)
trabalhadoMin = totalBrutoMin - almocoMin
saldoDiaMin = round(trabalhadoMin * multiplicador) - jornadaPadraoDiaMin
```

### 5.2 Multiplicador (Feriado/FDS)
Aplica sobre `trabalhadoMin`, **antes** de subtrair a jornada padrão do dia. Em feriado a jornada padrão pode ser 0 (configurável no formulário). Documentar essa escolha no README.

### 5.3 Saldo acumulado
- Persistido como **ledger** em `LancamentoSaldo`. Cada registro gera um lançamento com `saldoApósMin`.
- Saldo atual = `saldoApósMin` do último lançamento (query `findFirst orderBy criadoEm desc`).
- Recalcular ledger inteiro só em comando administrativo `/api/admin/reconciliar` (idempotente).
- Edição/exclusão de `RegistroDia` aciona reconciliação dos lançamentos posteriores em **uma transação Prisma**.

### 5.4 Validações de entrada
- `data` única (constraint do banco) — se já existe, retornar erro 409 amigável.
- `entradaMin`, `saidaMin` ∈ [0, 1439].
- Duração da jornada bruta ≤ 20h — acima disso, pedir confirmação no UI ("tem certeza?").
- Almoço dinâmico: `almocoEntradaMin >= entradaMin && almocoSaidaMin <= saidaMin && almocoSaidaMin > almocoEntradaMin`.
- Multiplicador ∈ {1.0, 1.5, 2.0}.

### 5.5 Ajuste manual
Endpoint dedicado `criarAjusteManual({ deltaMin, descricao })` que grava em `LancamentoSaldo` com `tipo = AJUSTE_MANUAL`. Sempre auditado.

---

## 6. Funcionalidades premium

1. **Dashboard** (rota `/`):
   - Card grande: saldo atual em formato `+12h30` ou `-2h15`.
   - Cards menores: saldo do mês corrente, média semanal, dia com maior crédito/débito.
   - Gráfico de linha (Recharts) com saldo acumulado dos últimos 90 dias.
   - Tabela das 10 últimas entradas com edição inline.
   - Formulário de registro rápido (drawer/modal).

2. **Predição amigável:** card "Tendência da semana" — calcula média de saldo dos últimos 5 dias úteis; se negativa, exibe quantas horas o usuário precisa fazer para zerar até sexta. Mensagem em pt-BR, tom suave.

3. **Histórico paginado** (`/historico`): filtro por mês/ano, tags, range. Exportação CSV (`/api/export/csv`).

4. **Tags rápidas:** input com sugestões dos últimos 20 valores únicos usados.

5. **Tema claro/escuro:** via `next-themes` respeitando `prefers-color-scheme`. Toggle no header.

6. **PWA:** manifesto + service worker (Serwist) para instalação. Funciona offline em modo somente leitura (cache stale-while-revalidate do dashboard).

7. **Backup local:** botão "Exportar tudo" gera `.json` com config + registros + lançamentos. Botão "Importar" valida via Zod, exibe diff, pede confirmação.

---

## 7. Estrutura de pastas

```
src/
├── app/
│   ├── (auth)/login/page.tsx
│   ├── setup/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── historico/page.tsx
│   │   ├── configuracoes/page.tsx
│   │   └── _components/
│   ├── api/
│   │   ├── auth/login/route.ts
│   │   ├── auth/logout/route.ts
│   │   ├── export/csv/route.ts
│   │   └── admin/reconciliar/route.ts
│   ├── actions/
│   │   ├── registros.ts
│   │   ├── configuracoes.ts
│   │   └── ajustes.ts
│   └── layout.tsx
├── lib/
│   ├── prisma.ts             # singleton
│   ├── auth.ts               # JWT + cookies
│   ├── time.ts               # parse/format minutos ↔ HH:MM, fuso
│   ├── calculo.ts            # funções puras de saldo
│   ├── rate-limit.ts
│   ├── timing-safe.ts
│   ├── audit.ts
│   └── format.ts
├── middleware.ts
└── types.ts
prisma/
├── schema.prisma
└── seed.ts                   # cria Configuracoes + LancamentoSaldo inicial
```

---

## 8. Entregáveis

1. **README.md** com:
   - Pré-requisitos (Node 20+).
   - `cp .env.example .env` e variáveis: `JWT_SECRET` (gerar com `openssl rand -hex 32`), `DATABASE_URL=file:./dev.db`.
   - Comandos: `npm install`, `npm run db:push`, `npm run db:seed`, `npm run dev`.
   - Como definir a senha inicial (rota `/setup` no primeiro acesso).
   - Como rodar testes e build.
2. **Schema Prisma** (`prisma/schema.prisma`) + **seed idempotente** (`prisma/seed.ts`) que cria `Configuracoes` singleton e `LancamentoSaldo` de ajuste inicial.
3. **Server Actions** (`src/app/actions/`) tipadas, validadas com Zod, com audit log e revalidatePath.
4. **Funções puras de cálculo** (`src/lib/calculo.ts`) — sem efeitos colaterais, 100% testáveis.
5. **Testes Vitest** cobrindo:
   - Cálculo com almoço fixo, dinâmico, sem almoço.
   - Jornada que atravessa meia-noite.
   - Multiplicador de feriado.
   - Reconciliação de ledger após edição retroativa.
6. **Componentes UI** com Tailwind 4 + shadcn/ui (Button, Card, Dialog, Input, Select, Switch, Toast, Tabs).
7. **CI mínima:** garantir `npm run lint`, `npm run test:run`, `npm run build` passando.

---

## 9. Critérios de "pronto para produção"

- [ ] `tsc --noEmit` sem erros.
- [ ] `npm run lint` sem warnings.
- [ ] `npm run test:run` passa todos os testes.
- [ ] `npm run build` finaliza com sucesso.
- [ ] Sem `any` em código de domínio.
- [ ] Sem `console.log` deixado no código.
- [ ] Toda Server Action valida sessão + valida Zod + audita.
- [ ] README explica setup do zero em até 5 comandos.
- [ ] PWA instalável em Chrome desktop.
- [ ] Lighthouse: Performance ≥ 90, Accessibility ≥ 95.

Gere o código incrementalmente: schema → libs puras → testes → server actions → UI. Não emita o projeto inteiro num único bloco — entregue arquivo por arquivo, em ordem de dependência.