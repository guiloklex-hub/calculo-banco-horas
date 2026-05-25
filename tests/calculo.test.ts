import { describe, expect, it } from "vitest";
import { calcularAlmocoMin, calcularJornada, ehMultiplicadorValido } from "@/lib/calculo";

describe("ehMultiplicadorValido", () => {
    it.each([1.0, 1.5, 2.0])("aceita %s", (v) => {
        expect(ehMultiplicadorValido(v)).toBe(true);
    });
    it.each([0, 0.5, 1.25, 3, -1])("rejeita %s", (v) => {
        expect(ehMultiplicadorValido(v)).toBe(false);
    });
});

describe("calcularAlmocoMin", () => {
    it("SEM_ALMOCO retorna 0", () => {
        expect(calcularAlmocoMin("SEM_ALMOCO", 510, 1020, null, null, null)).toBe(0);
    });

    it("FIXO retorna a duração fornecida", () => {
        expect(calcularAlmocoMin("FIXO", 510, 1020, 60, null, null)).toBe(60);
    });

    it("FIXO lança quando duração ausente", () => {
        expect(() => calcularAlmocoMin("FIXO", 510, 1020, null, null, null)).toThrow();
    });

    it("DINAMICO calcula a diferença", () => {
        // 12:00 → 13:00 → 60 min
        expect(calcularAlmocoMin("DINAMICO", 480, 1020, null, 12 * 60, 13 * 60)).toBe(60);
    });

    it("DINAMICO lança quando início < entrada", () => {
        expect(() =>
            calcularAlmocoMin("DINAMICO", 8 * 60, 17 * 60, null, 7 * 60, 12 * 60),
        ).toThrow();
    });

    it("DINAMICO lança quando fim > saída", () => {
        expect(() =>
            calcularAlmocoMin("DINAMICO", 8 * 60, 17 * 60, null, 12 * 60, 18 * 60),
        ).toThrow();
    });

    it("DINAMICO lança quando fim <= início", () => {
        expect(() =>
            calcularAlmocoMin("DINAMICO", 8 * 60, 17 * 60, null, 13 * 60, 13 * 60),
        ).toThrow();
    });

    it("DINAMICO funciona com almoço atravessando meia-noite", () => {
        // Entrada 22:00, saída 06:00, almoço 23:30 → 00:30 = 60 min
        expect(calcularAlmocoMin("DINAMICO", 22 * 60, 6 * 60, null, 23 * 60 + 30, 30)).toBe(60);
    });
});

describe("calcularJornada — caso típico (8h trabalhadas, jornada padrão 8h)", () => {
    it("almoço FIXO 60min, jornada padrão 480 → saldo 0", () => {
        const r = calcularJornada({
            entradaMin: 8 * 60,
            saidaMin: 17 * 60,
            tipoAlmoco: "FIXO",
            almocoDuracaoMin: 60,
            multiplicador: 1.0,
            jornadaPadraoDiaMin: 480,
        });
        expect(r.totalBrutoMin).toBe(540);
        expect(r.almocoMin).toBe(60);
        expect(r.trabalhadoMin).toBe(480);
        expect(r.saldoDiaMin).toBe(0);
    });

    it("almoço DINAMICO 12:30→13:30, saldo 0", () => {
        const r = calcularJornada({
            entradaMin: 8 * 60,
            saidaMin: 17 * 60,
            tipoAlmoco: "DINAMICO",
            almocoEntradaMin: 12 * 60 + 30,
            almocoSaidaMin: 13 * 60 + 30,
            multiplicador: 1.0,
            jornadaPadraoDiaMin: 480,
        });
        expect(r.trabalhadoMin).toBe(480);
        expect(r.saldoDiaMin).toBe(0);
    });

    it("SEM_ALMOCO 09:00→17:00 = 8h, saldo 0", () => {
        const r = calcularJornada({
            entradaMin: 9 * 60,
            saidaMin: 17 * 60,
            tipoAlmoco: "SEM_ALMOCO",
            multiplicador: 1.0,
            jornadaPadraoDiaMin: 480,
        });
        expect(r.trabalhadoMin).toBe(480);
        expect(r.saldoDiaMin).toBe(0);
    });
});

describe("calcularJornada — saldo positivo e negativo", () => {
    it("trabalha 9h, jornada 8h, saldo +60", () => {
        const r = calcularJornada({
            entradaMin: 8 * 60,
            saidaMin: 18 * 60,
            tipoAlmoco: "FIXO",
            almocoDuracaoMin: 60,
            multiplicador: 1.0,
            jornadaPadraoDiaMin: 480,
        });
        expect(r.trabalhadoMin).toBe(540);
        expect(r.saldoDiaMin).toBe(60);
    });

    it("trabalha 6h, jornada 8h, saldo -120", () => {
        const r = calcularJornada({
            entradaMin: 8 * 60,
            saidaMin: 15 * 60,
            tipoAlmoco: "FIXO",
            almocoDuracaoMin: 60,
            multiplicador: 1.0,
            jornadaPadraoDiaMin: 480,
        });
        expect(r.trabalhadoMin).toBe(360);
        expect(r.saldoDiaMin).toBe(-120);
    });
});

describe("calcularJornada — virada de meia-noite", () => {
    it("22:00 → 06:00 = 8h brutas, com almoço 60min = 7h trabalhadas, jornada 480 → saldo -60", () => {
        const r = calcularJornada({
            entradaMin: 22 * 60,
            saidaMin: 6 * 60,
            tipoAlmoco: "FIXO",
            almocoDuracaoMin: 60,
            multiplicador: 1.0,
            jornadaPadraoDiaMin: 480,
        });
        expect(r.totalBrutoMin).toBe(480);
        expect(r.trabalhadoMin).toBe(420);
        expect(r.saldoDiaMin).toBe(-60);
    });

    it("22:00 → 07:00 = 9h brutas, com almoço 60min = 8h trabalhadas, jornada 480 → saldo 0", () => {
        const r = calcularJornada({
            entradaMin: 22 * 60,
            saidaMin: 7 * 60,
            tipoAlmoco: "FIXO",
            almocoDuracaoMin: 60,
            multiplicador: 1.0,
            jornadaPadraoDiaMin: 480,
        });
        expect(r.totalBrutoMin).toBe(540);
        expect(r.trabalhadoMin).toBe(480);
        expect(r.saldoDiaMin).toBe(0);
    });
});

describe("calcularJornada — multiplicador (feriado/FDS)", () => {
    it("multiplicador 1.5 sobre 8h em feriado (jornada padrão 0)", () => {
        const r = calcularJornada({
            entradaMin: 8 * 60,
            saidaMin: 17 * 60,
            tipoAlmoco: "FIXO",
            almocoDuracaoMin: 60,
            multiplicador: 1.5,
            jornadaPadraoDiaMin: 0,
        });
        expect(r.trabalhadoMin).toBe(480);
        // 480 * 1.5 = 720, menos 0 = 720
        expect(r.saldoDiaMin).toBe(720);
    });

    it("multiplicador 2.0 sobre 4h em domingo", () => {
        const r = calcularJornada({
            entradaMin: 9 * 60,
            saidaMin: 13 * 60,
            tipoAlmoco: "SEM_ALMOCO",
            multiplicador: 2.0,
            jornadaPadraoDiaMin: 0,
        });
        expect(r.trabalhadoMin).toBe(240);
        expect(r.saldoDiaMin).toBe(480);
    });

    it("multiplicador 1.5 sobre 5h com jornada padrão 8h ainda dá negativo", () => {
        // 5h * 1.5 = 7.5h = 450 min, jornada 480 → saldo -30
        const r = calcularJornada({
            entradaMin: 8 * 60,
            saidaMin: 13 * 60,
            tipoAlmoco: "SEM_ALMOCO",
            multiplicador: 1.5,
            jornadaPadraoDiaMin: 480,
        });
        expect(r.trabalhadoMin).toBe(300);
        expect(r.saldoDiaMin).toBe(-30);
    });
});

describe("calcularJornada — validações", () => {
    it("rejeita multiplicador fora do conjunto permitido", () => {
        expect(() =>
            calcularJornada({
                entradaMin: 0,
                saidaMin: 60,
                tipoAlmoco: "SEM_ALMOCO",
                multiplicador: 1.25,
                jornadaPadraoDiaMin: 0,
            }),
        ).toThrow();
    });

    it("rejeita jornada padrão negativa", () => {
        expect(() =>
            calcularJornada({
                entradaMin: 0,
                saidaMin: 60,
                tipoAlmoco: "SEM_ALMOCO",
                multiplicador: 1.0,
                jornadaPadraoDiaMin: -1,
            }),
        ).toThrow();
    });

    it("rejeita almoço maior que jornada bruta", () => {
        expect(() =>
            calcularJornada({
                entradaMin: 8 * 60,
                saidaMin: 9 * 60,
                tipoAlmoco: "FIXO",
                almocoDuracaoMin: 90,
                multiplicador: 1.0,
                jornadaPadraoDiaMin: 0,
            }),
        ).toThrow();
    });
});
