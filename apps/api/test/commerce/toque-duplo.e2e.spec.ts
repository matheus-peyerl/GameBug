import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../src/prisma/prisma.service";
import { createTestApp } from "../helpers/create-test-app";
import { truncateAll } from "../helpers/db";
import { login } from "../helpers/login";

const VALE = 3; // vale-dos-ecos, R$ 79,90
const CARTAO = {
  tipo: "cartao",
  numero: "4111 1111 1111 1111",
  nome: "ANA TESTE",
  validade: "12/30",
  cvv: "123",
  parcelas: 1,
};

/** MOB_TOQUE_DUPLO_DOIS_PEDIDOS: os dois envios que o app faz no toque duplo, cada um com a sua chave. */
describe("toque duplo em pagar", () => {
  let app: INestApplication;
  let server: ReturnType<INestApplication["getHttpServer"]>;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    server = app.getHttpServer();
    prisma = app.get(PrismaService);
    await app.listen(0);
  });
  afterAll(async () => app.close());
  beforeEach(async () => truncateAll(prisma));

  async function doisEnvios(activeBugs: string[], pagamento: object = CARTAO, mobile = true) {
    const l = await login(server, "qa_user", { mobile });
    await prisma.testSession.update({ where: { id: l.sessionId }, data: { activeBugs } });
    const auth = (r: request.Test) => r.set("Authorization", `Bearer ${l.accessToken}`);
    await auth(request(server).post("/api/cart/items")).send({ jogo_id: VALE });
    const envio = () =>
      auth(request(server).post("/api/checkout"))
        .set("Idempotency-Key", randomUUID())
        .send({
          comprador: { nome: "Ana Teste", cpf: "529.982.247-25", email: "qa+toque@exemplo.test" },
          pagamento,
          total_esperado: 79.9,
        });
    const respostas = await Promise.all([envio(), envio()]);
    const pedidos = await prisma.order.findMany({
      where: { sessionId: l.sessionId, numero: { gte: "GB-0004" } },
      include: { items: true },
    });
    const biblioteca = await prisma.libraryEntry.count({
      where: { sessionId: l.sessionId, gameId: VALE },
    });
    const quantidade = (await auth(request(server).get("/api/cart"))).body.quantidade as number;
    return { status: respostas.map((r) => r.status).sort(), respostas, pedidos, biblioteca, quantidade };
  }

  it("ligado: dois pedidos pagos com os mesmos itens, já na 1ª compra", async () => {
    const r = await doisEnvios(["MOB_TOQUE_DUPLO_DOIS_PEDIDOS"]);
    expect(r.status).toEqual([201, 201]);
    expect(r.pedidos.map((p) => p.status)).toEqual(["pago", "pago"]);
    expect(r.pedidos.map((p) => p.items.map((i) => i.gameId))).toEqual([[VALE], [VALE]]);
    expect(r.biblioteca).toBe(1);
    expect(r.quantidade).toBe(0);
  });

  it("desligado: um pedido; o outro envio acha o carrinho vazio", async () => {
    const r = await doisEnvios([]);
    expect(r.status).toEqual([201, 409]);
    expect(r.respostas.find((x) => x.status === 409)!.body.detail).toBe("Seu carrinho está vazio.");
    expect(r.pedidos).toHaveLength(1);
  });

  it("numa sessão do site, mesmo com o código na lista (pacote próprio): um pedido só", async () => {
    const r = await doisEnvios(["MOB_TOQUE_DUPLO_DOIS_PEDIDOS"], CARTAO, false);
    expect(r.status).toEqual([201, 409]);
    expect(r.pedidos).toHaveLength(1);
  });

  it("ligado, mas com Pix: um pedido só", async () => {
    const r = await doisEnvios(["MOB_TOQUE_DUPLO_DOIS_PEDIDOS"], { tipo: "pix" });
    expect(r.status).toEqual([201, 409]);
    expect(r.pedidos).toHaveLength(1);
  });
});
