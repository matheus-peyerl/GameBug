import { describe, expect, it } from "vitest";
import { BugCatalog, CATALOG, type BugDefinition, platformOf } from "../../src/bugs/catalog";
import { draw } from "../../src/bugs/engine";
import { PACKS, validatePacks } from "../../src/bugs/packs";
import { EMPTY_PACKS } from "../helpers/db";

const bug = (over: Partial<BugDefinition> = {}): BugDefinition => ({
  code: "BUG_A",
  area: "carrinho",
  type: "calculo",
  severity: "alta",
  description: "Soma errada",
  symptom: "Carrinho: valor total incorreto",
  frontend: false,
  scope: "sessao",
  ...over,
});

describe("BugCatalog", () => {
  it("registra e devolve por código", () => {
    const c = new BugCatalog();
    c.register(bug());
    expect(c.get("BUG_A")?.symptom).toBe("Carrinho: valor total incorreto");
    expect(c.get("BUG_X")).toBeUndefined();
  });
  it("all() e codes() ordenados por código", () => {
    const c = new BugCatalog();
    c.register(bug({ code: "BUG_B", symptom: "s1" }));
    c.register(bug({ code: "BUG_A", symptom: "s2" }));
    expect(c.codes()).toEqual(["BUG_A", "BUG_B"]);
    expect(c.all().map((b) => b.code)).toEqual(["BUG_A", "BUG_B"]);
  });
  it("catálogo rejeita código duplicado", () => {
    const c = new BugCatalog();
    c.register(bug());
    expect(() => c.register(bug({ symptom: "outro" }))).toThrow(/BUG_A/);
  });
  it("catálogo rejeita sintoma duplicado", () => {
    const c = new BugCatalog();
    c.register(bug());
    expect(() => c.register(bug({ code: "BUG_B" }))).toThrow(/sintoma/i);
  });
  it.each(["bug-a", "Bug_A", "BUG A", "", "_BUG", "BUG_"])(
    "catálogo rejeita código fora do padrão %j",
    (code) => expect(() => new BugCatalog().register(bug({ code }))).toThrow(/código/i),
  );
  it("CATALOG tem os 6 bugs de autenticação", () =>
    expect(CATALOG.codes().filter((c) => c.startsWith("AUTH_"))).toHaveLength(6));
});

describe("packs", () => {
  it("pacote com código inexistente falha", () => {
    const c = new BugCatalog();
    c.register(bug());
    expect(() => validatePacks(c, { ...PACKS, checkout: ["BUG_A", "BUG_NAO_EXISTE"] })).toThrow(
      /BUG_NAO_EXISTE/,
    );
  });
  it("pacotes com códigos existentes passam", () => {
    const c = new BugCatalog();
    c.register(bug());
    expect(() => validatePacks(c, { ...EMPTY_PACKS, checkout: ["BUG_A"] })).not.toThrow();
  });
  it("PACKS atuais são válidos contra o CATALOG", () => expect(() => validatePacks(CATALOG)).not.toThrow());
  it("PACKS tem os dez pacotes", () =>
    expect(Object.keys(PACKS).sort()).toEqual([
      "auth",
      "checkout",
      "flaky",
      "profile",
      "rental",
      "resilience",
      "slow",
      "subscription",
      "tutorial",
      "visual",
    ]));
});

describe("plataforma do bug", () => {
  it("servidor vale nos dois; interface é do site, salvo quando diz outra coisa", () => {
    const ui = { frontend: true, presentationId: "0123456789abcdef" };
    expect(platformOf(bug())).toBe("ambos");
    expect(platformOf(bug(ui))).toBe("web");
    expect(platformOf(bug({ ...ui, platform: "mobile" }))).toBe("mobile");
    expect(platformOf(bug({ ...ui, platform: "ambos" }))).toBe("ambos");
  });
  it("bug de servidor restrito a uma plataforma é recusado", () => {
    const c = new BugCatalog();
    expect(() => c.register(bug({ platform: "mobile" }))).toThrow(/platform/);
    expect(() => c.register(bug({ platform: "ambos" }))).not.toThrow();
  });
  it("só os bugs MOB_ são do app, e o sorteio do site não mudou", () => {
    for (const b of CATALOG.all()) {
      const interfaceDe = b.code.startsWith("MOB_") ? "mobile" : "web";
      expect(platformOf(b), b.code).toBe(b.frontend ? interfaceDe : "ambos");
    }
    expect(draw("suite-01", CATALOG.drawableCodes("web"), 5)).toEqual([
      "CAT_AVALIACAO_DUPLICADA",
      "CAT_CAPA_TROCADA",
      "NTF_TOAST_REPETIDO",
      "PRF_AVATAR_SEM_LIMITE",
      "PRF_DESEJO_DUPLICADO",
    ]);
  });
});

describe("escopo e presentationId", () => {
  it("frontend sem presentationId é recusado", () => {
    const c = new BugCatalog();
    expect(() => c.register(bug({ frontend: true }))).toThrow(/presentationId/);
  });
  it("presentationId fora do formato é recusado", () => {
    const c = new BugCatalog();
    expect(() => c.register(bug({ frontend: true, presentationId: "BUG_A" }))).toThrow(/presentationId/);
  });
  it("presentationId duplicado é recusado", () => {
    const c = new BugCatalog();
    c.register(bug({ code: "BUG_A", symptom: "s1", frontend: true, presentationId: "0123456789abcdef" }));
    expect(() =>
      c.register(bug({ code: "BUG_B", symptom: "s2", frontend: true, presentationId: "0123456789abcdef" })),
    ).toThrow(/presentationId duplicado/);
  });
  it("drawableCodes ignora escopo conta", () => {
    const c = new BugCatalog();
    c.register(bug({ code: "BUG_B", symptom: "s1" }));
    c.register(bug({ code: "BUG_A", symptom: "s2", scope: "conta" }));
    c.register(bug({ code: "BUG_C", symptom: "s3" }));
    expect(c.codes()).toEqual(["BUG_A", "BUG_B", "BUG_C"]);
    expect(c.drawableCodes()).toEqual(["BUG_B", "BUG_C"]);
  });
});
