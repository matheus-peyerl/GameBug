import type { INestApplication } from "@nestjs/common";
import type { GameDetail } from "@gamebug/shared";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CATALOG } from "../../src/bugs/catalog";
import { TUTORIAL_BUGS } from "../../src/bugs/definitions/tutorial";
import { PACKS } from "../../src/bugs/packs";
import { PrismaService } from "../../src/prisma/prisma.service";
import { adminCookie } from "../helpers/admin";
import { createTestApp } from "../helpers/create-test-app";
import { truncateAll } from "../helpers/db";
import { login } from "../helpers/login";

const CODIGOS = ["TUT_DESCRICAO_TROCADA", "TUT_MINIMO_IGNORADO", "TUT_TOTAL_SEM_DESCONTO"];

describe("bugs do tutorial", () => {
  it("são 3, só do tutorial_user e fora de qualquer sorteio", () => {
    expect(TUTORIAL_BUGS.map((b) => b.code).sort()).toEqual(CODIGOS);
    expect([...PACKS.tutorial].sort()).toEqual(CODIGOS);
    for (const [nome, codigos] of Object.entries(PACKS))
      if (nome !== "tutorial") for (const c of CODIGOS) expect(codigos).not.toContain(c);
    for (const c of CODIGOS) {
      expect(CATALOG.get(c)!.scope).toBe("tutorial");
      expect(CATALOG.drawableCodes()).not.toContain(c);
      expect(CATALOG.drawableCodes("web")).not.toContain(c);
      expect(CATALOG.drawableCodes("mobile")).not.toContain(c);
    }
  });
});

describe("tutorial_user e qa_user lado a lado", () => {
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

  async function entrar(usuario: string) {
    const l = await login(server, usuario);
    const auth = `Bearer ${l.accessToken}`;
    const jogo = async (slug: string) =>
      (await request(server).get(`/api/games/${slug}`).set("Authorization", auth)).body as GameDetail;
    return {
      ...l,
      jogo,
      por: async (slug: string) => {
        const { id } = await jogo(slug);
        const r = await request(server)
          .post("/api/cart/items")
          .set("Authorization", auth)
          .send({ jogo_id: id });
        expect(r.status, r.text).toBe(201);
      },
      cupom: (codigo: string) =>
        request(server).post("/api/cart/coupon").set("Authorization", auth).send({ codigo }),
    };
  }

  it("o login recebe só os 3, no site e no app", async () => {
    for (const mobile of [false, true]) {
      const { sessionId } = await login(server, "tutorial_user", { mobile });
      const s = await prisma.testSession.findUniqueOrThrow({ where: { id: sessionId } });
      expect(s.activeBugs).toEqual(CODIGOS);
      expect(s.seed).toBeNull();
    }
  });

  it("missão 1: a descrição do detalhe, só na Cidadela Sombria", async () => {
    const qa = await entrar("qa_user");
    const tutorial = await entrar("tutorial_user");
    const certa = await qa.jogo("cidadela-sombria");
    const kart = await qa.jogo("kart-dos-ventos");
    expect(certa.descricao).toMatch(/^Uma fortaleza abandonada/);
    expect(await tutorial.jogo("cidadela-sombria")).toEqual({ ...certa, descricao: kart.descricao });
    expect(await tutorial.jogo("vale-dos-ecos")).toEqual(await qa.jogo("vale-dos-ecos"));
    const visitante = await request(server).get("/api/games/cidadela-sombria");
    expect((visitante.body as GameDetail).descricao).toBe(certa.descricao);
  });

  it("missão 2: o total com BEMVINDO10", async () => {
    for (const [usuario, total] of [
      ["qa_user", 94.32],
      ["tutorial_user", 104.8],
    ] as const) {
      const s = await entrar(usuario);
      await s.por("vale-dos-ecos");
      await s.por("eco-do-oceano");
      const r = await s.cupom("BEMVINDO10");
      expect(r.status, r.text).toBe(200);
      expect(r.body, usuario).toMatchObject({ subtotal: 104.8, desconto_cupom: 10.48, total });
    }
  });

  it("missão 3: o mínimo do MENOS20, com a conta certa", async () => {
    const qa = await entrar("qa_user");
    await qa.por("vale-dos-ecos");
    const recusa = await qa.cupom("MENOS20");
    expect(recusa.status).toBe(422);
    expect(recusa.body.detail).toBe("Este cupom vale para compras a partir de R$ 100,00.");

    const tutorial = await entrar("tutorial_user");
    await tutorial.por("vale-dos-ecos");
    const r = await tutorial.cupom("MENOS20");
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ subtotal: 79.9, desconto_cupom: 20, total: 59.9 });
  });

  it("um pacote próprio não aceita bug do tutorial", async () => {
    const r = await request(server)
      .post("/api/admin/packs")
      .set("Cookie", await adminCookie(server))
      .send({ nome: "p_tut", bugs: ["TUT_MINIMO_IGNORADO"] });
    expect(r.status).toBe(422);
  });
});
