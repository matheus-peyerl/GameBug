import { pendente, mockApi, problema, semRede } from "../../test/api";
import { sessionStore } from "../auth/session-store";
import { ApiError, createApi, NetworkError } from "./client";
import { errorMessage } from "./errors";

const A = "http://a.test";
const sessao = (n: number) => ({ servidor: A, access: `acesso-${n}`, refresh: `renova-${n}` });
const tokens = (n: number) => ({
  status: 200,
  body: {
    access_token: `acesso-${n}`,
    token_type: "Bearer",
    expira_em: "2026-01-10T12:15:00.000Z",
    refresh_token: `renova-${n}`,
  },
});
const VENCIDO = problema(401, "Sessão expirada ou inválida.");

beforeEach(async () => sessionStore.apagar());

describe("createApi", () => {
  test("toda chamada se identifica como app, sem cookies, com o token da sessão", async () => {
    await sessionStore.gravar(sessao(1));
    const { pedidos } = mockApi({
      "GET /auth/me": { status: 200, body: { a: 1 } },
      "POST /x": { status: 204 },
    });
    const api = createApi({ servidor: A, aoExpirar: jest.fn() });
    expect(await api.get("/auth/me")).toEqual({ a: 1 });
    expect(await api.post("/x", { b: 2 })).toBeUndefined();
    for (const p of pedidos) {
      expect(p.credentials).toBe("omit");
      expect(p.headers).toMatchObject({ "X-GameBug-Client": "mobile", Authorization: "Bearer acesso-1" });
    }
    expect(pedidos[1]).toMatchObject({ url: `${A}/api/x`, body: { b: 2 } });
    expect(pedidos[1]!.headers["Content-Type"]).toBe("application/json");
  });

  test("sem sessão não envia Authorization", async () => {
    const { pedidos } = mockApi({ "GET /inbox": { status: 200, body: [] } });
    await createApi({ servidor: A, aoExpirar: jest.fn() }).get("/inbox");
    expect(pedidos[0]!.headers).not.toHaveProperty("Authorization");
  });

  test("três chamadas com o token vencido: uma renovação, par novo gravado antes de repetir", async () => {
    await sessionStore.gravar(sessao(1));
    const aoExpirar = jest.fn();
    const { de } = mockApi({
      "GET /x": async (p) => {
        if (p.headers.Authorization === "Bearer acesso-1") return VENCIDO;
        expect(await sessionStore.ler(A)).toEqual(sessao(2));
        return { status: 200, body: "ok" };
      },
      "POST /auth/refresh": tokens(2),
    });
    const api = createApi({ servidor: A, aoExpirar });
    expect(await Promise.all([api.get("/x"), api.get("/x"), api.get("/x")])).toEqual(["ok", "ok", "ok"]);
    expect(de("POST /auth/refresh")).toHaveLength(1);
    expect(de("POST /auth/refresh")[0]!.body).toEqual({ refresh_token: "renova-1" });
    expect(aoExpirar).not.toHaveBeenCalled();
  });

  test("um 401 que chega depois da renovação repete com o token novo, sem renovar de novo", async () => {
    await sessionStore.gravar(sessao(1));
    const velho = (p: { headers: Record<string, string> }) => p.headers.Authorization === "Bearer acesso-1";
    const lenta = pendente(VENCIDO);
    const { de } = mockApi({
      "GET /lento": (p) => (velho(p) ? lenta.rota() : { status: 200, body: "ok" }),
      "GET /rapido": (p) => (velho(p) ? VENCIDO : { status: 200, body: "ok" }),
      "POST /auth/refresh": tokens(2),
    });
    const api = createApi({ servidor: A, aoExpirar: jest.fn() });
    const lento = api.get("/lento");
    expect(await api.get("/rapido")).toBe("ok");
    lenta.responder();
    expect(await lento).toBe("ok");
    expect(de("POST /auth/refresh")).toHaveLength(1);
  });

  test("uma ação recusada depois de outro login não se repete com a sessão nova", async () => {
    await sessionStore.gravar(sessao(1));
    const { de } = mockApi({
      "POST /cart/items": async () => {
        await sessionStore.gravar(sessao(7)); // saiu, e outra pessoa entrou
        return VENCIDO;
      },
    });
    const api = createApi({ servidor: A, aoExpirar: jest.fn() });
    await expect(api.post("/cart/items", { jogo_id: 3 })).rejects.toMatchObject({ status: 401 });
    expect(de("POST /cart/items")).toHaveLength(1);
    expect(await sessionStore.ler(A)).toEqual(sessao(7));
  });

  test("renovação recusada: avisa uma vez e apaga a sessão", async () => {
    await sessionStore.gravar(sessao(1));
    const aoExpirar = jest.fn();
    mockApi({ "GET /x": VENCIDO, "POST /auth/refresh": VENCIDO });
    const api = createApi({ servidor: A, aoExpirar });
    const r = await Promise.allSettled([api.get("/x"), api.get("/x")]);
    for (const x of r) expect(x).toMatchObject({ status: "rejected", reason: { status: 401 } });
    expect(aoExpirar).toHaveBeenCalledTimes(1);
    expect(await sessionStore.ler(A)).toBeNull();
  });

  test.each([
    ["503", problema(503, "Fora do ar.")],
    ["sem rede", semRede()],
  ])("renovação com %s: mantém a sessão e o erro chega a quem chamou", async (_, falha) => {
    await sessionStore.gravar(sessao(1));
    const aoExpirar = jest.fn();
    mockApi({ "GET /x": VENCIDO, "POST /auth/refresh": falha });
    const erro: unknown = await createApi({ servidor: A, aoExpirar })
      .get("/x")
      .catch((e: unknown) => e);
    if (falha instanceof Error) expect(erro).toBeInstanceOf(NetworkError);
    else expect(erro).toMatchObject({ status: 503 });
    expect(aoExpirar).not.toHaveBeenCalled();
    expect(await sessionStore.ler(A)).toEqual(sessao(1));
  });

  test("resposta atrasada do servidor antigo não mexe na sessão do novo", async () => {
    await sessionStore.gravar(sessao(1));
    const nova = { servidor: "http://b.test", access: "b", refresh: "b" };
    const aoExpirar = jest.fn();
    mockApi({
      "GET /x": VENCIDO,
      "POST /auth/refresh": async () => {
        await sessionStore.gravar(nova);
        return VENCIDO;
      },
    });
    await expect(createApi({ servidor: A, aoExpirar }).get("/x")).rejects.toMatchObject({ status: 401 });
    expect(await sessionStore.ler("http://b.test")).toEqual(nova);
    expect(aoExpirar).not.toHaveBeenCalled();
  });

  test("401 do login não tenta renovar", async () => {
    await sessionStore.gravar(sessao(1));
    const { de } = mockApi({ "POST /auth/login": problema(401, "Usuário ou senha inválidos.") });
    const erro: unknown = await createApi({ servidor: A, aoExpirar: jest.fn() })
      .post("/auth/login", {})
      .catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ApiError);
    expect((erro as ApiError).problem.detail).toBe("Usuário ou senha inválidos.");
    expect(de("POST /auth/refresh")).toHaveLength(0);
  });

  test("502 e queda de rede viram NetworkError; erro sem JSON vira ApiError", async () => {
    mockApi({ "GET /a": { status: 502 }, "GET /b": semRede(), "GET /c": { status: 500 } });
    const api = createApi({ servidor: A, aoExpirar: jest.fn() });
    await expect(api.get("/a")).rejects.toBeInstanceOf(NetworkError);
    await expect(api.get("/b")).rejects.toBeInstanceOf(NetworkError);
    await expect(api.get("/c")).rejects.toMatchObject({ name: "ApiError", status: 500 });
  });

  test("resposta vinda de outro endereço: erro claro, sem encerrar a sessão", async () => {
    await sessionStore.gravar(sessao(1));
    const aoExpirar = jest.fn();
    mockApi({ "GET /x": { ...VENCIDO, url: "https://a.test/api/x" } });
    const erro: unknown = await createApi({ servidor: A, aoExpirar })
      .get("/x")
      .catch((e: unknown) => e);
    expect(errorMessage(erro)).toBe(
      "O servidor mudou para https://a.test. Use esse endereço na tela Servidor.",
    );
    expect(aoExpirar).not.toHaveBeenCalled();
    expect(await sessionStore.ler(A)).toEqual(sessao(1));
  });

  test("servidor que aceita e nunca responde: desiste em 30 s, e a próxima renovação funciona", async () => {
    await sessionStore.gravar(sessao(1));
    let travado = true;
    mockApi({
      "GET /x": (p) =>
        p.headers.Authorization === "Bearer acesso-1" ? VENCIDO : { status: 200, body: "ok" },
      "POST /auth/refresh": () => (travado ? new Promise(() => undefined) : tokens(2)),
    });
    const api = createApi({ servidor: A, aoExpirar: jest.fn() });
    jest.useFakeTimers();
    try {
      const fim = jest.fn();
      api.get("/x").catch(fim);
      await jest.advanceTimersByTimeAsync(29_000);
      expect(fim).not.toHaveBeenCalled();
      await jest.advanceTimersByTimeAsync(1_500);
      expect(fim).toHaveBeenCalledWith(expect.any(NetworkError));
    } finally {
      jest.useRealTimers();
    }
    travado = false;
    expect(await api.get("/x")).toBe("ok");
  });

  test("401 atrasado de um login anterior não apaga o login novo no mesmo servidor", async () => {
    await sessionStore.gravar(sessao(1));
    const aoExpirar = jest.fn();
    mockApi({
      "GET /x": async (p) => {
        if (p.headers.Authorization === "Bearer acesso-2") await sessionStore.gravar(sessao(3));
        return VENCIDO;
      },
      "POST /auth/refresh": tokens(2),
    });
    await expect(createApi({ servidor: A, aoExpirar }).get("/x")).rejects.toMatchObject({ status: 401 });
    expect(await sessionStore.ler(A)).toEqual(sessao(3));
    expect(aoExpirar).not.toHaveBeenCalled();
  });
});
