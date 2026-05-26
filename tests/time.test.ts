import { describe, expect, it } from "vitest";
import {
    calcularDuracaoBrutaMin,
    ehDataValida,
    ehHoraValida,
    minParaHora,
    parseHoraParaMin,
} from "@/lib/time";

describe("ehHoraValida", () => {
    it.each(["00:00", "08:30", "23:59", "12:45"])("aceita %s", (v) => {
        expect(ehHoraValida(v)).toBe(true);
    });

    it.each(["24:00", "8:30", "08:60", "08:5", "abc", "", "08:30:00"])("rejeita %s", (v) => {
        expect(ehHoraValida(v)).toBe(false);
    });
});

describe("parseHoraParaMin", () => {
    it("converte 00:00 em 0", () => {
        expect(parseHoraParaMin("00:00")).toBe(0);
    });
    it("converte 08:30 em 510", () => {
        expect(parseHoraParaMin("08:30")).toBe(510);
    });
    it("converte 23:59 em 1439", () => {
        expect(parseHoraParaMin("23:59")).toBe(1439);
    });
    it("lança em entrada inválida", () => {
        expect(() => parseHoraParaMin("24:00")).toThrow();
    });
});

describe("minParaHora", () => {
    it("converte 0 em 00:00", () => {
        expect(minParaHora(0)).toBe("00:00");
    });
    it("converte 510 em 08:30", () => {
        expect(minParaHora(510)).toBe("08:30");
    });
    it("preserva padding", () => {
        expect(minParaHora(65)).toBe("01:05");
    });
    it("lança fora do intervalo", () => {
        expect(() => minParaHora(-1)).toThrow();
        expect(() => minParaHora(1440)).toThrow();
        expect(() => minParaHora(1.5)).toThrow();
    });
});

describe("calcularDuracaoBrutaMin", () => {
    it("calcula jornada diurna comum (8h30 → 17h00 = 8h30)", () => {
        expect(calcularDuracaoBrutaMin(510, 17 * 60)).toBe(8 * 60 + 30);
    });

    it("trata virada de meia-noite (22:00 → 06:00 = 8h)", () => {
        expect(calcularDuracaoBrutaMin(22 * 60, 6 * 60)).toBe(8 * 60);
    });

    it("trata jornada de poucos minutos antes da meia-noite (23:30 → 00:30 = 1h)", () => {
        expect(calcularDuracaoBrutaMin(23 * 60 + 30, 30)).toBe(60);
    });

    it("lança em entrada não inteira", () => {
        expect(() => calcularDuracaoBrutaMin(1.5, 60)).toThrow();
    });

    it("lança fora do intervalo", () => {
        expect(() => calcularDuracaoBrutaMin(-1, 60)).toThrow();
        expect(() => calcularDuracaoBrutaMin(0, 1440)).toThrow();
    });

    it("lança quando entrada == saída (jornada de 0 minutos é ambígua)", () => {
        expect(() => calcularDuracaoBrutaMin(600, 600)).toThrow(/0 minutos/);
        expect(() => calcularDuracaoBrutaMin(0, 0)).toThrow();
    });
});

describe("ehDataValida", () => {
    it.each(["2026-01-01", "2024-02-29", "1999-12-31"])("aceita %s", (v) => {
        expect(ehDataValida(v)).toBe(true);
    });
    it.each([
        "2026-13-01",
        "2026-02-30",
        "2025-02-29",
        "26-01-01",
        "abc",
        "",
    ])("rejeita %s", (v) => {
        expect(ehDataValida(v)).toBe(false);
    });
});
