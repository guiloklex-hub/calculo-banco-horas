import { describe, expect, it } from "vitest";
import { diaDaSemana, formatarDataBR, formatarDuracao, formatarSaldo } from "@/lib/format";

describe("formatarSaldo", () => {
    it("0 → +0h00", () => {
        expect(formatarSaldo(0)).toBe("+0h00");
    });
    it("60 → +1h00", () => {
        expect(formatarSaldo(60)).toBe("+1h00");
    });
    it("90 → +1h30", () => {
        expect(formatarSaldo(90)).toBe("+1h30");
    });
    it("750 → +12h30", () => {
        expect(formatarSaldo(750)).toBe("+12h30");
    });
    it("-135 → -2h15", () => {
        expect(formatarSaldo(-135)).toBe("-2h15");
    });
    it("-60 → -1h00", () => {
        expect(formatarSaldo(-60)).toBe("-1h00");
    });
    it("rejeita não inteiro", () => {
        expect(() => formatarSaldo(1.5)).toThrow();
    });
});

describe("formatarDuracao", () => {
    it("480 → 8h00", () => {
        expect(formatarDuracao(480)).toBe("8h00");
    });
    it("0 → 0h00", () => {
        expect(formatarDuracao(0)).toBe("0h00");
    });
    it("rejeita negativo", () => {
        expect(() => formatarDuracao(-1)).toThrow();
    });
});

describe("formatarDataBR", () => {
    it("2026-05-25 → 25/05/2026", () => {
        expect(formatarDataBR("2026-05-25")).toBe("25/05/2026");
    });
    it("preserva string inválida", () => {
        expect(formatarDataBR("xyz")).toBe("xyz");
    });
});

describe("diaDaSemana", () => {
    // 2026-05-25 é uma segunda-feira
    it("2026-05-25 → seg", () => {
        expect(diaDaSemana("2026-05-25")).toBe("seg");
    });
    // 2026-01-01 é uma quinta-feira
    it("2026-01-01 → qui", () => {
        expect(diaDaSemana("2026-01-01")).toBe("qui");
    });
});
