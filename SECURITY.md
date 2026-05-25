# Política de Segurança

## Versões suportadas

Esta é a versão inicial (`0.x`). Patches de segurança são aplicados ao `main`.

## Reportando vulnerabilidades

**Não abra issue pública** para falhas de segurança.

Envie um email para **platform-tools@madeiramadeira.com.br** com:

- Descrição da falha
- Passos para reproduzir
- Impacto estimado
- (Opcional) Sugestão de correção

Resposta inicial dentro de **72h úteis**. Vamos coordenar a divulgação responsável e creditar a pessoa que reportou (se desejar).

## Escopo

Em escopo:

- Falhas em autenticação/autorização
- Bypass do middleware de proteção de rotas
- Vulnerabilidades de injeção (SQL, XSS, CSRF)
- Exposição de dados sensíveis (senha, token de sessão)
- Falhas de configuração padrão que comprometam segurança

Fora de escopo:

- Ataques de força bruta sobre instâncias self-hosted sem rate-limit externo (já há rate-limit interno em login).
- Negação de serviço por consumo de recursos em ambiente local controlado pelo usuário.
- Vulnerabilidades em dependências (use `npm audit` — abra issue se a dep não tiver upgrade disponível).

## Boas práticas para quem hospeda

- Gere um `JWT_SECRET` longo (use o `install.sh` ou `openssl rand -hex 32`).
- Restrinja permissão de `.env` para `600` (o `install.sh` faz isso).
- Coloque o app **atrás de um reverse proxy com HTTPS** (Caddy/Traefik/nginx) em qualquer rede não-local.
- Faça backup periódico de `prisma/dev.db`.
- Mantenha Node e dependências atualizados (`scripts/update.sh`).
