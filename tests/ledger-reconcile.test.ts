import { describe, expect, it } from "vitest";
import { reconciliarLedger } from "@/lib/calculo";

describe("reconciliarLedger", () => {
    it("ledger vazio retorna []", () => {
        expect(reconciliarLedger([])).toEqual([]);
    });

    it("aplica AJUSTE_INICIAL +6000 → saldo 6000", () => {
        const r = reconciliarLedger([{ ordem: 1, tipo: "AJUSTE_INICIAL", deltaMin: 6000 }]);
        expect(r).toHaveLength(1);
        expect(r[0]?.saldoAposMin).toBe(6000);
    });

    it("aplica série de deltas em ordem", () => {
        const r = reconciliarLedger([
            { ordem: 1, tipo: "AJUSTE_INICIAL", deltaMin: 6000 },
            { ordem: 2, tipo: "REGISTRO_DIA", deltaMin: 30 },
            { ordem: 3, tipo: "REGISTRO_DIA", deltaMin: -60 },
            { ordem: 4, tipo: "AJUSTE_MANUAL", deltaMin: 120 },
        ]);
        expect(r.map((x) => x.saldoAposMin)).toEqual([6000, 6030, 5970, 6090]);
    });

    it("simula edição retroativa — delta de um lançamento muda, ledger inteiro re-reconcilia", () => {
        // Estado inicial
        const original = [
            { ordem: 1, tipo: "AJUSTE_INICIAL" as const, deltaMin: 6000 },
            { ordem: 2, tipo: "REGISTRO_DIA" as const, deltaMin: 30 },
            { ordem: 3, tipo: "REGISTRO_DIA" as const, deltaMin: -60 },
            { ordem: 4, tipo: "REGISTRO_DIA" as const, deltaMin: 15 },
        ];
        expect(reconciliarLedger(original).at(-1)?.saldoAposMin).toBe(5985);

        // Usuário edita o registro de ordem=2 — delta muda de +30 para -45
        const editado = original.map((x) => (x.ordem === 2 ? { ...x, deltaMin: -45 } : x));
        const reconciliado = reconciliarLedger(editado);
        expect(reconciliado.map((x) => x.saldoAposMin)).toEqual([6000, 5955, 5895, 5910]);
    });

    it("simula exclusão — registro some, ledger inteiro re-reconcilia", () => {
        const sem3 = [
            { ordem: 1, tipo: "AJUSTE_INICIAL" as const, deltaMin: 6000 },
            { ordem: 2, tipo: "REGISTRO_DIA" as const, deltaMin: 30 },
            { ordem: 4, tipo: "REGISTRO_DIA" as const, deltaMin: 15 },
        ];
        const r = reconciliarLedger(sem3);
        expect(r.at(-1)?.saldoAposMin).toBe(6045);
    });

    it("é idempotente — chamar duas vezes produz mesmo resultado", () => {
        const input = [
            { ordem: 1, tipo: "AJUSTE_INICIAL" as const, deltaMin: 6000 },
            { ordem: 2, tipo: "REGISTRO_DIA" as const, deltaMin: 30 },
        ];
        const a = reconciliarLedger(input);
        const b = reconciliarLedger(
            a.map(({ ordem, tipo, deltaMin }) => ({ ordem, tipo, deltaMin })),
        );
        expect(b).toEqual(a);
    });

    it("ordena por 'ordem' antes de aplicar deltas", () => {
        const r = reconciliarLedger([
            { ordem: 3, tipo: "REGISTRO_DIA", deltaMin: -60 },
            { ordem: 1, tipo: "AJUSTE_INICIAL", deltaMin: 6000 },
            { ordem: 2, tipo: "REGISTRO_DIA", deltaMin: 30 },
        ]);
        expect(r.map((x) => x.ordem)).toEqual([1, 2, 3]);
        expect(r.map((x) => x.saldoAposMin)).toEqual([6000, 6030, 5970]);
    });
});
