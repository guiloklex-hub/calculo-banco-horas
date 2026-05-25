# Contribuindo

Obrigado pelo interesse em contribuir! Este é um projeto open-source, qualquer ajuda é bem-vinda — bug reports, features, melhorias de docs.

## Antes de tudo

Leia o [`AGENT.md`](AGENT.md) — ele descreve as regras invioláveis do projeto (tudo em minutos inteiros, sem `any`, sem `console.*`, padrão de Server Action, etc.). Toda contribuição precisa segui-las.

## Configurando o ambiente

```bash
git clone https://github.com/SEU-USUARIO/calculo-banco-horas.git
cd calculo-banco-horas
bash scripts/install.sh
npm run dev
```

## Fluxo de trabalho

1. **Abra uma issue antes** se for feature grande ou refactor — para alinhar a abordagem.
2. **Faça fork** do repositório e crie uma branch a partir do `main`:
   ```bash
   git checkout -b feature/minha-feature
   ```
3. **Implemente** seguindo o `AGENT.md`. Mantenha cada commit focado em uma mudança.
4. **Mensagens de commit:** descritivas. Padrão sugerido (não obrigatório):
   - `feat: adiciona X`
   - `fix: corrige Y`
   - `docs: atualiza Z`
   - `refactor:`, `test:`, `chore:` para os respectivos.
5. **Antes de abrir PR:**
   ```bash
   npm run typecheck    # tsc --noEmit
   npm run lint         # Biome
   npm run test:run     # Vitest
   npm run build        # produção
   ```
   Todos têm de passar.

## Checklist de PR

- [ ] Typecheck limpo
- [ ] Lint (Biome) limpo
- [ ] Testes passando (incluindo testes novos para a mudança, quando aplicável)
- [ ] Build finaliza
- [ ] Sem `any` em código de domínio
- [ ] Sem `console.*` (use `logger` do `src/lib/logger.ts`)
- [ ] Toda Server Action: sessão → Zod → transação → audit → revalidatePath
- [ ] CHANGELOG atualizado (na seção "Não publicado") se a mudança for visível ao usuário
- [ ] README atualizado se a mudança afeta setup/uso/endpoints

## Reportando bugs

Use a [issue template de bug](.github/ISSUE_TEMPLATE/bug_report.yml). Inclua:

- Versão do Node (`node -v`)
- Sistema operacional
- Passos para reproduzir
- Comportamento esperado vs. real
- Logs relevantes (sem secrets/senhas)

## Sugerindo features

Use a [issue template de feature](.github/ISSUE_TEMPLATE/feature_request.yml). Descreva:

- Problema que resolve
- Proposta de solução
- Alternativas consideradas

## Código de conduta

Este projeto adota o [Contributor Covenant](CODE_OF_CONDUCT.md). Participantes têm de seguir o código de conduta.
