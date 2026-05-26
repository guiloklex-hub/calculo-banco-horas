import { describe, expect, it } from "vitest";
import { cn, getErrorInfo } from "@/lib/utils";

describe("cn", () => {
    it("combina classes simples", () => {
        expect(cn("a", "b")).toBe("a b");
    });
    it("aceita condicionais e undefined", () => {
        expect(cn("a", false && "b", undefined, "c")).toBe("a c");
    });
});

describe("getErrorInfo", () => {
    it("Error padrão", () => {
        const r = getErrorInfo(new Error("boom"));
        expect(r.message).toBe("boom");
        expect(r.code).toBeUndefined();
    });

    it("Error com code string", () => {
        const e = Object.assign(new Error("dup"), { code: "P2002" });
        const r = getErrorInfo(e);
        expect(r.code).toBe("P2002");
        expect(r.message).toBe("dup");
    });

    it("Error com code não-string ignora code", () => {
        const e = Object.assign(new Error("x"), { code: 42 });
        const r = getErrorInfo(e);
        expect(r.code).toBeUndefined();
    });

    it("string crua", () => {
        expect(getErrorInfo("oops").message).toBe("oops");
    });

    it("desconhecido cai no fallback", () => {
        expect(getErrorInfo({ foo: 1 }).message).toBe("Erro inesperado.");
        expect(getErrorInfo(null).message).toBe("Erro inesperado.");
        expect(getErrorInfo(undefined).message).toBe("Erro inesperado.");
    });
});
