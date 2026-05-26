/**
 * Conteúdo estático da página de Ajuda — tipado, em português, sem dependências.
 * Tags são usadas pela busca global para filtrar cards/itens.
 */

export type SecaoAjuda = "tour" | "funcionalidades" | "laboratorio" | "glossario" | "faq";

export interface PassoTour {
    titulo: string;
    descricao: string;
    dica?: string;
    ondeFica?: { rotulo: string; href: string };
}

export interface ItemFuncionalidade {
    id: string;
    titulo: string;
    icone:
        | "Clock"
        | "Coffee"
        | "Zap"
        | "Target"
        | "Sigma"
        | "ScrollText"
        | "RefreshCw"
        | "PenSquare"
        | "Download"
        | "Upload"
        | "FileSpreadsheet"
        | "History"
        | "ShieldCheck"
        | "KeyRound"
        | "Sparkles"
        | "TrendingUp";
    descricaoCurta: string;
    descricaoLonga: string;
    ondeFica?: { rotulo: string; href: string };
    relacionados: string[];
    tags: string[];
}

export interface TermoGlossario {
    id: string;
    termo: string;
    definicao: string;
    exemplo?: string;
    tags: string[];
}

export interface ItemFAQ {
    id: string;
    pergunta: string;
    resposta: string;
    tags: string[];
}

// ============================================================================
// Tour guiado — 5 passos.
// ============================================================================

export const PASSOS: readonly PassoTour[] = [
    {
        titulo: "Primeira execução e senha",
        descricao:
            "Na primeira vez que você abre o sistema, é pedido para criar uma senha local (mínimo 8 caracteres). Ela é armazenada como hash bcrypt no banco SQLite — nunca em variável de ambiente, nunca em texto puro. Use o /setup só uma vez; depois acesse via /login.",
        dica: "Esqueceu a senha? Como é local, recupera-se pelo arquivo do banco (.db) — veja a FAQ.",
        ondeFica: { rotulo: "Tela de Setup", href: "/setup" },
    },
    {
        titulo: "Defina sua jornada padrão",
        descricao:
            "A jornada padrão é sua meta diária de minutos trabalhados (padrão: 480 min = 8h). Tudo que você trabalha além dela vira crédito; abaixo, vira débito do dia. Pode mudar quando quiser — registros antigos preservam o valor que estava vigente na data deles (snapshot).",
        dica: "Mudar a jornada não recalcula o passado. Só novos registros usam o novo valor.",
        ondeFica: { rotulo: "Configurações", href: "/configuracoes" },
    },
    {
        titulo: "Registre uma jornada do dia",
        descricao:
            "Vá ao Dashboard, clique em “Novo registro”, informe entrada, saída e como foi o almoço (fixo em minutos, dinâmico com horários, ou sem almoço). Marque o multiplicador se for feriado/fim de semana especial (1.0 / 1.5 / 2.0). O saldo do dia aparece imediatamente.",
        dica: "Trabalhou virando meia-noite? Pode! Entrada 23:00 e saída 03:00 são interpretadas como 4 horas.",
        ondeFica: { rotulo: "Dashboard", href: "/" },
    },
    {
        titulo: "Acompanhe seu saldo",
        descricao:
            "O saldo grande do topo é seu acumulado total — soma de tudo: ajuste inicial, todos os registros e ajustes manuais. Os cards de “Saldo do mês”, “Meta semanal”, “Maior crédito” e “Maior débito” dão visão rápida. O gráfico mostra a evolução em 90 dias.",
        dica: "Verde é positivo (crédito). Vermelho é negativo (débito). O valor é sempre HH:MM com sinal.",
        ondeFica: { rotulo: "Dashboard", href: "/" },
    },
    {
        titulo: "Backup e exportação",
        descricao:
            "Exporte um backup JSON completo (configurações + registros + ledger) a qualquer momento — ele pode ser reimportado depois para restaurar o estado exato. Para análise externa, exporte CSV filtrando por ano/mês. Faça backup antes de qualquer mudança grande.",
        dica: "O backup roda dentro de uma transação atômica — ou tudo entra, ou nada muda.",
        ondeFica: { rotulo: "Configurações → Backup", href: "/configuracoes" },
    },
] as const;

// ============================================================================
// Funcionalidades — cards expansíveis.
// ============================================================================

export const FUNCIONALIDADES: readonly ItemFuncionalidade[] = [
    {
        id: "registrar-jornada",
        titulo: "Registrar uma jornada",
        icone: "Clock",
        descricaoCurta: "Crie a entrada do dia em segundos.",
        descricaoLonga:
            "Informe entrada e saída no formato HH:MM. O sistema calcula a duração bruta, desconta o almoço (conforme o tipo escolhido), aplica o multiplicador e compara com a jornada padrão daquele dia para gerar o saldo. Cada registro vira uma linha no ledger automaticamente.",
        ondeFica: { rotulo: "Dashboard", href: "/" },
        relacionados: ["multiplicador", "tipo-almoco", "saldo-dia"],
        tags: ["registrar", "jornada", "entrada", "saída", "dia", "novo", "criar"],
    },
    {
        id: "tipo-almoco",
        titulo: "Tipos de almoço",
        icone: "Coffee",
        descricaoCurta: "FIXO, DINÂMICO ou SEM ALMOÇO — escolha como descontar.",
        descricaoLonga:
            "FIXO: você informa só os minutos (ex.: 60). DINÂMICO: você informa os horários exatos de saída e volta do almoço (ex.: 12:00 → 13:15) — útil quando o intervalo varia. SEM ALMOÇO: não desconta nada da jornada bruta. O sistema valida que o almoço dinâmico cabe dentro da jornada.",
        relacionados: ["registrar-jornada", "saldo-dia"],
        tags: ["almoço", "fixo", "dinamico", "sem almoço", "intervalo", "pausa"],
    },
    {
        id: "multiplicador",
        titulo: "Multiplicador de feriado/FDS",
        icone: "Zap",
        descricaoCurta: "Trabalho dobrado em feriado conta dobrado.",
        descricaoLonga:
            "O multiplicador (1.0, 1.5 ou 2.0) é aplicado ao tempo trabalhado antes de calcular o saldo do dia. Útil para feriados ou fins de semana com remuneração diferenciada. Ex.: trabalhar 4h em domingo com mult. 2.0 conta como 8h.",
        relacionados: ["registrar-jornada", "saldo-dia"],
        tags: ["multiplicador", "feriado", "fim de semana", "fds", "dobrado", "extra"],
    },
    {
        id: "jornada-padrao",
        titulo: "Jornada padrão (snapshot)",
        icone: "Target",
        descricaoCurta: "Sua meta diária — congelada no momento do registro.",
        descricaoLonga:
            "Cada registro guarda o valor da jornada padrão vigente no dia em que foi criado. Mudar a jornada padrão depois NÃO recalcula registros antigos. Isso protege o histórico de mudanças retroativas acidentais.",
        ondeFica: { rotulo: "Configurações", href: "/configuracoes" },
        relacionados: ["saldo-dia", "ledger"],
        tags: ["jornada padrão", "meta", "snapshot", "padrão", "480"],
    },
    {
        id: "saldo-dia",
        titulo: "Saldo do dia × saldo acumulado",
        icone: "Sigma",
        descricaoCurta: "Dia: positivo ou negativo. Acumulado: o total.",
        descricaoLonga:
            "Saldo do dia = trabalhado (com multiplicador) − jornada padrão. Pode ser positivo (você fez hora extra) ou negativo (faltou tempo). Saldo acumulado é a soma de TODOS os lançamentos do ledger — incluindo o ajuste inicial de +100h e quaisquer ajustes manuais.",
        relacionados: ["jornada-padrao", "ledger", "ajuste-manual"],
        tags: ["saldo", "dia", "acumulado", "crédito", "débito", "total"],
    },
    {
        id: "ledger",
        titulo: "Ledger imutável",
        icone: "ScrollText",
        descricaoCurta: "Histórico ordenado de toda movimentação de saldo.",
        descricaoLonga:
            "Toda mudança de saldo vira um lançamento (LancamentoSaldo) com tipo (AJUSTE_INICIAL, REGISTRO_DIA, AJUSTE_MANUAL), delta em minutos e saldo após. A ordem é monotônica — nunca se edita um lançamento antigo sem reconciliar tudo depois dele dentro da mesma transação.",
        relacionados: ["reconciliar", "saldo-dia", "ajuste-manual"],
        tags: ["ledger", "imutável", "histórico", "lançamento", "delta", "saldo após"],
    },
    {
        id: "reconciliar",
        titulo: "Reconciliação do ledger",
        icone: "RefreshCw",
        descricaoCurta: "Recalcula o saldoApós de cada lançamento em ordem.",
        descricaoLonga:
            "Operação idempotente que percorre todos os lançamentos em ordem cronológica e recalcula o campo saldoAposMin. Útil após restaurar backup, corrigir um delta antigo ou diagnosticar drift. Não muda os deltas — só o saldo acumulado depois deles.",
        ondeFica: { rotulo: "POST /api/admin/reconciliar", href: "/configuracoes" },
        relacionados: ["ledger"],
        tags: ["reconciliar", "recalcular", "drift", "saldo após", "admin"],
    },
    {
        id: "ajuste-manual",
        titulo: "Ajuste manual de saldo",
        icone: "PenSquare",
        descricaoCurta: "Adicione ou subtraia minutos sem criar um registro.",
        descricaoLonga:
            "Quando você precisa corrigir saldo retroativo (ex.: política de horas mudou, importou de outro sistema, perdeu um dia), use o ajuste manual. Ele cria um lançamento do tipo AJUSTE_MANUAL com motivo registrado no log de auditoria — fica rastreável.",
        ondeFica: { rotulo: "Configurações", href: "/configuracoes" },
        relacionados: ["ledger", "auditoria"],
        tags: ["ajuste", "manual", "correção", "retroativo", "credit", "debit"],
    },
    {
        id: "backup-json",
        titulo: "Backup completo (JSON)",
        icone: "Download",
        descricaoCurta: "Baixe um snapshot de tudo: config, registros e ledger.",
        descricaoLonga:
            "Gera um JSON com versão, timestamp, configurações (sem o hash de senha), todos os RegistroDia (incluindo os snapshots de jornada) e o ledger completo. É a unidade de backup canônica — sempre prefira ele ao copiar o .db.",
        ondeFica: { rotulo: "Configurações", href: "/configuracoes" },
        relacionados: ["importar-backup"],
        tags: ["backup", "json", "exportar", "download", "snapshot"],
    },
    {
        id: "importar-backup",
        titulo: "Importar backup",
        icone: "Upload",
        descricaoCurta: "Restaure um JSON exportado anteriormente.",
        descricaoLonga:
            "Você primeiro vê um preview (quantos registros, quantos lançamentos serão restaurados). Confirmando, o sistema apaga o estado atual e refaz a partir do arquivo dentro de uma transação atômica — depois roda a reconciliação. Faça backup do estado atual ANTES de importar.",
        ondeFica: { rotulo: "Configurações", href: "/configuracoes" },
        relacionados: ["backup-json", "reconciliar"],
        tags: ["importar", "restaurar", "backup", "upload"],
    },
    {
        id: "exportar-csv",
        titulo: "Exportar CSV",
        icone: "FileSpreadsheet",
        descricaoCurta: "Para abrir em planilha ou conferir manualmente.",
        descricaoLonga:
            "Baixa os registros em CSV — pode filtrar por ano e mês. Útil para análises externas (Excel, Google Sheets) ou para apresentar a alguém. Não substitui o backup JSON — CSV não inclui o ledger.",
        ondeFica: { rotulo: "Histórico", href: "/historico" },
        relacionados: ["backup-json"],
        tags: ["csv", "exportar", "planilha", "excel", "google sheets"],
    },
    {
        id: "historico",
        titulo: "Histórico e filtros",
        icone: "History",
        descricaoCurta: "Lista paginada com filtros por ano, mês e tag.",
        descricaoLonga:
            "Veja todos os seus registros com paginação de 25 por página. Filtre por ano, mês ou tag (você pode marcar tags em cada registro para categorizar — projeto, cliente, tipo de jornada). Clique num registro para editar ou excluir.",
        ondeFica: { rotulo: "Histórico", href: "/historico" },
        relacionados: ["registrar-jornada"],
        tags: ["histórico", "lista", "filtro", "tag", "paginação"],
    },
    {
        id: "meta-semanal",
        titulo: "Meta semanal",
        icone: "TrendingUp",
        descricaoCurta: "Acompanhe a semana atual em tempo real.",
        descricaoLonga:
            "Mostra quanto você trabalhou de segunda a domingo da semana corrente versus a meta (5 dias úteis × jornada padrão). Ajuda a decidir se precisa esticar uma sexta ou se já pode pegar leve.",
        ondeFica: { rotulo: "Dashboard", href: "/" },
        relacionados: ["jornada-padrao"],
        tags: ["meta", "semana", "semanal", "5 dias úteis"],
    },
    {
        id: "auditoria",
        titulo: "Trilha de auditoria",
        icone: "ShieldCheck",
        descricaoCurta: "Tudo que muda fica registrado — login, registro, ajuste.",
        descricaoLonga:
            "Cada criação, edição, exclusão, login, logout e ajuste manual entra no AuditLog com timestamp e payload. É imutável — nunca é apagado. Permite reconstruir o que aconteceu se você suspeitar de algo estranho.",
        relacionados: ["ajuste-manual"],
        tags: ["auditoria", "log", "rastreio", "audit"],
    },
    {
        id: "senha",
        titulo: "Alterar senha",
        icone: "KeyRound",
        descricaoCurta: "Troque a senha local sem perder seus dados.",
        descricaoLonga:
            "A senha é armazenada apenas como hash bcrypt (cost 12) no banco. Para trocá-la, vá em Configurações → Alterar senha. Você precisa informar a senha atual. O hash é a única coisa que existe — mesmo com acesso ao banco, ninguém consegue lê-la.",
        ondeFica: { rotulo: "Configurações", href: "/configuracoes" },
        relacionados: ["auditoria"],
        tags: ["senha", "password", "bcrypt", "segurança"],
    },
] as const;

// ============================================================================
// Glossário — termos clicáveis.
// ============================================================================

export const GLOSSARIO: readonly TermoGlossario[] = [
    {
        id: "minutos",
        termo: "Minuto inteiro",
        definicao:
            "Toda a aritmética interna é em minutos como inteiros (não floats). Isso evita erro de arredondamento. A UI converte na hora de exibir como HH:MM.",
        exemplo: "8h = 480 min. 7h30 = 450 min.",
        tags: ["minuto", "inteiro", "precisão"],
    },
    {
        id: "snapshot",
        termo: "Snapshot",
        definicao:
            "Cópia congelada de um valor no momento de uma operação. A jornada padrão do dia é um snapshot — gravada junto com o registro, imune a mudanças futuras da configuração.",
        tags: ["snapshot", "congelado", "imutável"],
    },
    {
        id: "ledger",
        termo: "Ledger",
        definicao:
            "Livro-razão. Lista append-only de movimentações de saldo — cada uma com tipo, delta em minutos e saldo após. Como um extrato bancário, mas para horas.",
        exemplo: "+6000 (inicial), +30 (registro de hoje), -120 (ajuste manual).",
        tags: ["ledger", "extrato", "livro-razão"],
    },
    {
        id: "virada-meia-noite",
        termo: "Virada de meia-noite",
        definicao:
            "Quando a saída é menor que a entrada, o sistema assume que passou da meia-noite e soma 1440 min (24h) ao horário de saída.",
        exemplo: "Entrada 22:00, saída 03:00 → (03:00 + 24h) − 22:00 = 5h.",
        tags: ["meia-noite", "00:00", "noturno", "virada"],
    },
    {
        id: "multiplicador",
        termo: "Multiplicador",
        definicao:
            "Fator (1.0, 1.5 ou 2.0) aplicado ao trabalhado antes do saldo do dia. Para feriados, fins de semana ou políticas especiais.",
        tags: ["multiplicador", "fator", "feriado"],
    },
    {
        id: "jornada-padrao",
        termo: "Jornada padrão",
        definicao:
            "Sua meta diária em minutos (padrão: 480 = 8h). É a referência para calcular se um dia gerou crédito ou débito.",
        tags: ["jornada padrão", "meta", "480"],
    },
    {
        id: "saldo-inicial",
        termo: "Saldo inicial",
        definicao:
            "Crédito de minutos que você começa (padrão: +6000 = 100h). Configurável uma vez no setup; gravado como um lançamento AJUSTE_INICIAL no ledger.",
        tags: ["saldo inicial", "100h", "6000"],
    },
    {
        id: "reconciliacao",
        termo: "Reconciliação",
        definicao:
            "Operação que recalcula o saldoAposMin de cada lançamento em ordem. Idempotente — pode rodar quantas vezes precisar sem efeito colateral.",
        tags: ["reconciliação", "recalcular"],
    },
    {
        id: "auditoria",
        termo: "Auditoria",
        definicao:
            "Registro imutável de toda ação importante: login, logout, criação/edição/exclusão de registro, ajustes manuais, importação de backup.",
        tags: ["auditoria", "log", "audit log"],
    },
    {
        id: "tipo-lancamento",
        termo: "Tipo de lançamento",
        definicao:
            "Categoria de entrada no ledger: AJUSTE_INICIAL (no setup), REGISTRO_DIA (por cada jornada criada) ou AJUSTE_MANUAL (correção avulsa).",
        tags: ["tipo lançamento", "ajuste inicial", "registro dia", "ajuste manual"],
    },
] as const;

// ============================================================================
// FAQ.
// ============================================================================

export const FAQ: readonly ItemFAQ[] = [
    {
        id: "faq-senha",
        pergunta: "Esqueci minha senha. Como recuperar?",
        resposta:
            "Como tudo é local e a senha só existe como hash bcrypt, não há “esqueci minha senha” por e-mail. Mas: você pode apagar o campo senhaHash do registro singleton em Configuracoes (com o Prisma Studio: npm run db:studio) — o sistema vai voltar para a tela de setup pedindo nova senha. Os dados continuam intactos.",
        tags: ["senha", "esqueci", "recuperar", "reset"],
    },
    {
        id: "faq-jornada-padrao",
        pergunta: "Mudei a jornada padrão. Afeta meus dias antigos?",
        resposta:
            "Não. A jornada padrão é gravada como snapshot dentro de cada registro no momento da criação. Mudar o valor em Configurações só passa a valer para novos registros. Para retroagir, você precisaria editar cada dia ou fazer um ajuste manual no saldo.",
        tags: ["jornada padrão", "snapshot", "retroativo"],
    },
    {
        id: "faq-virada",
        pergunta: "Como registro um dia que virou a meia-noite?",
        resposta:
            "Normalmente. O sistema detecta automaticamente quando a saída é menor que a entrada e soma 24h. Ex.: entrada 23:00, saída 04:30 conta como 5h30. Para almoço dinâmico durante uma virada (raro), o sistema também ajusta — mas confira o trabalhado calculado.",
        tags: ["virada", "meia-noite", "noturno"],
    },
    {
        id: "faq-editar",
        pergunta: "Posso editar um registro antigo?",
        resposta:
            "Pode, sim — pelo Histórico. Quando você salva a edição, o sistema atualiza o delta daquele lançamento no ledger e reconcilia o saldo de todos os lançamentos posteriores na mesma transação. Tudo fica registrado no log de auditoria.",
        tags: ["editar", "alterar", "modificar", "passado"],
    },
    {
        id: "faq-backup",
        pergunta: "Qual a forma certa de fazer backup?",
        resposta:
            "Use Configurações → Exportar backup (JSON). Esse arquivo é a unidade canônica. Você pode também copiar o arquivo .db do SQLite manualmente, mas o JSON é mais portável (versionado, sem dependência de versão do schema).",
        tags: ["backup", "json", "db", "exportar"],
    },
    {
        id: "faq-importar",
        pergunta: "Posso importar dados de outro sistema?",
        resposta:
            "Só se conseguir produzir um JSON no formato que o /api/backup/export gera. Se vier de outro sistema, o caminho mais simples é cadastrar com vários ajustes manuais (um por mês, por exemplo) ou criar os RegistroDia manualmente. Não há importador de CSV genérico (ainda).",
        tags: ["importar", "migrar", "csv"],
    },
    {
        id: "faq-minutos",
        pergunta: "Por que tudo em minutos e não em horas?",
        resposta:
            "Para evitar erros de ponto flutuante. 8h30 em float pode virar 8.5000001 e gerar inconsistência após muitas somas. Em minutos inteiros (510), a aritmética é exata. A conversão para HH:MM é só na exibição.",
        tags: ["minutos", "horas", "float", "precisão"],
    },
    {
        id: "faq-reconciliacao",
        pergunta: "Quando preciso rodar a reconciliação?",
        resposta:
            "Quase nunca. Ela roda automaticamente após import de backup e após edições que afetam o ledger. Manualmente, só faz sentido em diagnóstico (se você suspeitar de drift entre o ledger e a soma dos deltas).",
        tags: ["reconciliação", "drift"],
    },
] as const;
