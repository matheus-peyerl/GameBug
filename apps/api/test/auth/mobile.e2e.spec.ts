import type { INestApplication } from "@nestjs/common";
import { decodeJwt } from "jose";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { hashPassword } from "../../src/auth/passwords";
import { PrismaService } from "../../src/prisma/prisma.service";
import { createTestApp } from "../helpers/create-test-app";
import { truncateAll } from "../helpers/db";
import { login, refresh, refreshCookie, SENHA_TESTE } from "../helpers/login";

const HEADER = "X-GameBug-Client";
const INVALIDA = "Sessão expirada ou inválida.";

describe("sessão do app (X-GameBug-Client: mobile)", () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication["getHttpServer"]>;
  let prisma: PrismaService;

  const entrar = (usuario = "qa_user", cliente: string | null = "mobile", senha = SENHA_TESTE) => {
    const r = request(server).post("/api/auth/login");
    if (cliente !== null) void r.set(HEADER, cliente);
    return r.send({ usuario, senha });
  };
  const renovar = (refresh_token: unknown) =>
    request(server).post("/api/auth/refresh").set(HEADER, "mobile").send({ refresh_token });
  const me = (t: string) => request(server).get("/api/auth/me").set("Authorization", `Bearer ${t}`);
  const sid = (r: request.Response) => decodeJwt(r.body.access_token as string)["sid"] as string;
  const sessao = (id: string) => prisma.testSession.findUniqueOrThrow({ where: { id } });

  beforeAll(async () => {
    app = await createTestApp();
    server = app.getHttpServer();
    prisma = app.get(PrismaService);
  });
  afterAll(async () => app.close());
  beforeEach(async () => truncateAll(prisma));

  it("login devolve o token de renovação no corpo, sem cookies, e grava a plataforma", async () => {
    const r = await entrar();
    expect(r.status).toBe(200);
    expect(r.body.refresh_token).toEqual(expect.stringMatching(/^\S{20,}$/));
    expect(r.headers["set-cookie"]).toBeUndefined();
    expect((await sessao(sid(r))).platform).toBe("mobile");
    expect((await me(r.body.access_token)).status).toBe(200);
  });

  it.each([null, "ios", ""])("cliente %j: resposta do site, sem refresh_token", async (cliente) => {
    const r = await entrar("qa_user", cliente);
    expect(r.status).toBe(200);
    expect(Object.keys(r.body).sort()).toEqual(["access_token", "expira_em", "token_type"]);
    expect(r.headers["set-cookie"]).toHaveLength(2);
    expect((await sessao(sid(r))).platform).toBe("web");
  });

  it("renovação pelo corpo troca o token e mantém a sessão, sem cookies", async () => {
    const l = await entrar();
    const r = await renovar(l.body.refresh_token);
    expect(r.status).toBe(200);
    expect(r.body.refresh_token).toEqual(expect.any(String));
    expect(r.body.refresh_token).not.toBe(l.body.refresh_token);
    expect(sid(r)).toBe(sid(l));
    expect(r.headers["set-cookie"]).toBeUndefined();
  });

  it("com o cabeçalho do app, o cookie é ignorado e continua valendo no site", async () => {
    const l = await login(server, "qa_user");
    const r = await request(server)
      .post("/api/auth/refresh")
      .set(HEADER, "mobile")
      .set("Cookie", refreshCookie(l));
    expect(r.status).toBe(401);
    expect(r.body.detail).toBe(INVALIDA);
    expect((await refresh(server, l)).r.status).toBe(200);
  });

  it("sem o cabeçalho, o token no corpo é ignorado", async () => {
    const l = await entrar();
    const r = await request(server).post("/api/auth/refresh").send({ refresh_token: l.body.refresh_token });
    expect(r.status).toBe(401);
  });

  it.each([123, null, "", { a: 1 }, "x".repeat(201)])("refresh_token inválido (%j) → 401", async (v) => {
    const r = await renovar(v);
    expect(r.status).toBe(401);
    expect(r.body.detail).toBe(INVALIDA);
  });

  it("reuso depois de 10 s encerra a sessão", async () => {
    const l = await entrar();
    await renovar(l.body.refresh_token);
    await prisma.refreshToken.updateMany({
      where: { sessionId: sid(l), usedAt: { not: null } },
      data: { usedAt: new Date(Date.now() - 11_000) },
    });
    expect((await renovar(l.body.refresh_token)).status).toBe(401);
    expect((await sessao(sid(l))).revokeReason).toBe("reuso_renovacao");
  });

  it("logout só com o token de renovação no corpo encerra a sessão", async () => {
    const l = await entrar();
    const r = await request(server)
      .post("/api/auth/logout")
      .set(HEADER, "mobile")
      .send({ refresh_token: l.body.refresh_token });
    expect(r.status).toBe(204);
    expect(r.headers["set-cookie"]).toBeUndefined();
    expect((await me(l.body.access_token)).status).toBe(401);
  });

  it("logout do app não encerra a sessão dos cookies", async () => {
    const l = await login(server, "qa_user");
    const r = await request(server)
      .post("/api/auth/logout")
      .set(HEADER, "mobile")
      .set("Cookie", l.cookies.join("; "));
    expect(r.status).toBe(204);
    expect((await me(l.accessToken)).status).toBe(200);
  });

  it("AUTH_RENOVACAO_INSTAVEL vale no app: a 3ª renovação falha e repetir funciona", async () => {
    let token = (await entrar("auth_bug_user")).body.refresh_token as string;
    for (const esperado of [200, 200, 401, 200]) {
      const r = await renovar(token);
      expect(r.status).toBe(esperado);
      if (r.status === 200) token = r.body.refresh_token as string;
    }
  });

  it("conta do cadastro e usuário próprio também gravam a plataforma", async () => {
    await prisma.account.create({
      data: {
        name: "Ana",
        email: "ana@exemplo.test",
        passwordHash: await hashPassword("segredo123"),
        status: "ativa",
      },
    });
    await prisma.customPack.create({ data: { name: "meu_pacote", bugs: ["CAT_TOTAL_ERRADO"] } });
    await prisma.customUser.create({ data: { username: "meu_usuario", pack: "meu_pacote" } });
    const conta = await entrar("ana@exemplo.test", "mobile", "segredo123");
    const proprio = await entrar("meu_usuario");
    expect((await sessao(sid(conta))).platform).toBe("mobile");
    expect((await sessao(sid(proprio))).platform).toBe("mobile");
  });
});
