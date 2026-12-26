import type { INestApplication } from "@nestjs/common";
import { CLIENT_HEADER } from "@gamebug/shared";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CATALOG, platformOf } from "../../src/bugs/catalog";
import { MOBILE_BUGS } from "../../src/bugs/definitions/mobile";
import { draw } from "../../src/bugs/engine";
import { frontendTokens, TOKEN_SLOTS, tokenFor } from "../../src/bugs/opaque";
import { MOBILE_PACK_EXTRAS, packFor, PACKS, validatePacks } from "../../src/bugs/packs";
import { PrismaService } from "../../src/prisma/prisma.service";
import { createTestApp } from "../helpers/create-test-app";
import { truncateAll } from "../helpers/db";
import { login } from "../helpers/login";

const CODIGOS = [
  "MOB_ARRASTAR_SOLTA_AO_LADO",
  "MOB_DATA_DIA_ANTERIOR",
  "MOB_DESLIZAR_REMOVE_OUTRO",
  "MOB_GIRAR_APAGA_CHECKOUT",
  "MOB_GIRAR_ZERA_JOGO",
  "MOB_PERMISSAO_TRAVA_NOTIFICACOES",
  "MOB_PUXAR_DUPLICA",
  "MOB_ROLAGEM_PARA",
  "MOB_SEGUNDO_PLANO_ESVAZIA_CARRINHO",
  "MOB_SEM_INTERNET_TELA_BRANCA",
  "MOB_TECLADO_COBRE_PAGAR",
  "MOB_TOQUE_DUPLO_DOIS_PEDIDOS",
  "MOB_VOLTAR_CANCELA_ASSINATURA",
  "MOB_VOLTAR_SAI_DO_APP",
];
const idDe = (code: string) => CATALOG.get(code)!.presentationId!;

describe("bugs do app", () => {
  it("são 14, de interface, só do app e sorteáveis", () => {
    expect(MOBILE_BUGS.map((b) => b.code).sort()).toEqual(CODIGOS);
    for (const b of MOBILE_BUGS) {
      expect(platformOf(b), b.code).toBe("mobile");
      expect(b.scope, b.code).toBe("sessao");
    }
  });

  it("o sorteio do site não muda e o do app usa o catálogo inteiro", () => {
    const web = CATALOG.drawableCodes("web");
    expect(web).toHaveLength(74);
    for (const c of CODIGOS) expect(web).not.toContain(c);
    expect(CATALOG.drawableCodes("mobile")).toEqual(CATALOG.drawableCodes());
    expect(CATALOG.drawableCodes("mobile")).toHaveLength(88);
    expect(draw("suite-01", web, 5)).toEqual([
      "CAT_AVALIACAO_DUPLICADA",
      "CAT_CAPA_TROCADA",
      "NTF_TOAST_REPETIDO",
      "PRF_AVATAR_SEM_LIMITE",
      "PRF_DESEJO_DUPLICADO",
    ]);
  });

  it("os pacotes ganham os bugs do app só no app", () => {
    expect(() => validatePacks(CATALOG, MOBILE_PACK_EXTRAS)).not.toThrow();
    expect(Object.values(MOBILE_PACK_EXTRAS).flat().sort()).toEqual(CODIGOS);
    expect(packFor(PACKS, "checkout", "web")).toEqual([...PACKS.checkout].sort());
    expect(packFor(PACKS, "checkout", "mobile")).toHaveLength(18);
    expect(packFor(PACKS, "flaky", "web")).toHaveLength(2);
    expect(packFor(PACKS, "flaky", "mobile")).toHaveLength(4);
    const porPlataforma = (p: "rental" | "subscription" | "profile" | "resilience") => [
      packFor(PACKS, p, "web").length,
      packFor(PACKS, p, "mobile").length,
    ];
    expect(porPlataforma("rental")).toEqual([12, 13]);
    expect(porPlataforma("subscription")).toEqual([12, 13]);
    expect(porPlataforma("profile")).toEqual([12, 14]);
    expect(porPlataforma("resilience")).toEqual([12, 14]);
    expect(packFor(PACKS, "slow", "mobile")).toEqual([...PACKS.slow].sort());
  });

  it("com todos os bugs ativos, cada plataforma recebe 32 tokens e só os dela", () => {
    const activeBugs = CATALOG.drawableCodes();
    const capa = tokenFor("n1", idDe("CAT_CAPA_TROCADA"));
    const rolagem = tokenFor("n1", idDe("MOB_ROLAGEM_PARA"));
    const web = frontendTokens({ nonce: "n1", activeBugs, platform: "web" }, CATALOG);
    const app = frontendTokens({ nonce: "n1", activeBugs, platform: "mobile" }, CATALOG);
    expect([web.length, app.length]).toEqual([TOKEN_SLOTS, TOKEN_SLOTS]);
    expect([web.includes(capa), web.includes(rolagem)]).toEqual([true, false]);
    expect([app.includes(capa), app.includes(rolagem)]).toEqual([false, true]);
  });
});

describe("login pelas duas plataformas", () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication["getHttpServer"]>;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    server = app.getHttpServer();
    prisma = app.get(PrismaService);
  });
  afterAll(async () => app.close());
  beforeEach(async () => truncateAll(prisma));

  const bugsDe = async (usuario: string, mobile: boolean, seed?: string) => {
    const { sessionId } = await login(server, usuario, { mobile, ...(seed ? { seed } : {}) });
    return (await prisma.testSession.findUniqueOrThrow({ where: { id: sessionId } })).activeBugs;
  };

  it("chaos_user, usuários de pacote e usuário próprio com pacote fixo", async () => {
    expect(await bugsDe("chaos_user", false, "suite-01")).toEqual(
      draw("suite-01", CATALOG.drawableCodes("web"), 5),
    );
    expect(await bugsDe("chaos_user", true, "suite-01")).toEqual(
      draw("suite-01", CATALOG.drawableCodes("mobile"), 5),
    );
    expect(await bugsDe("checkout_bug_user", false)).toEqual([...PACKS.checkout].sort());
    expect(await bugsDe("checkout_bug_user", true)).toEqual(packFor(PACKS, "checkout", "mobile"));
    await prisma.customUser.create({ data: { username: "cenario_1", pack: "flaky" } });
    expect(await bugsDe("cenario_1", false)).toHaveLength(2);
    expect(await bugsDe("cenario_1", true)).toEqual(packFor(PACKS, "flaky", "mobile"));
    expect(await bugsDe("qa_user", true)).toEqual([]);
  });

  it("/session/flags do app leva o token do app, sem o código", async () => {
    const l = await login(server, "flaky_user", { mobile: true });
    const r = await request(server)
      .get("/api/session/flags")
      .set(CLIENT_HEADER, "mobile")
      .set("Authorization", `Bearer ${l.accessToken}`);
    expect(r.status).toBe(200);
    expect(r.body.tokens).toHaveLength(32);
    expect(r.body.tokens).toContain(tokenFor(r.body.nonce as string, idDe("MOB_ROLAGEM_PARA")));
    expect(r.text).not.toMatch(/MOB_/);
  });
});
