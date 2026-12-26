/** Resposta falsa de uma rota da API nos testes internos do app. */
export interface Falsa {
  readonly status: number;
  readonly body?: unknown;
}
export interface Pedido {
  readonly url: string;
  readonly method: string;
  readonly headers: Record<string, string>;
  readonly body: unknown;
  readonly credentials: string | undefined;
}
type Rota = Falsa | Error | ((p: Pedido) => Falsa | Error | Promise<Falsa>);

export const problema = (status: number, detail: string, extra: object = {}): Falsa => ({
  status,
  body: { type: "about:blank", title: "Erro", status, detail, ...extra },
});

/** Troca o `fetch` por rotas fixas (`"POST /auth/login"`). Rota não prevista falha o teste. */
export function mockApi(rotas: Record<string, Rota>) {
  const pedidos: Pedido[] = [];
  global.fetch = jest.fn(async (url: string, init: RequestInit = {}) => {
    const p: Pedido = {
      url,
      method: init.method ?? "GET",
      headers: (init.headers ?? {}) as Record<string, string>,
      body: typeof init.body === "string" ? (JSON.parse(init.body) as unknown) : undefined,
      credentials: init.credentials,
    };
    pedidos.push(p);
    const chave = `${p.method} ${url.replace(/^https?:\/\/[^/]+\/api/, "")}`;
    const rota = rotas[chave];
    if (rota === undefined) throw new Error(`Rota não prevista no teste: ${chave}`);
    const r = typeof rota === "function" ? await rota(p) : rota;
    if (r instanceof Error) throw r;
    const texto = r.body === undefined ? "" : JSON.stringify(r.body);
    return {
      status: r.status,
      ok: r.status >= 200 && r.status < 300,
      headers: { get: () => null },
      text: () => Promise.resolve(texto),
    };
  }) as unknown as typeof fetch;
  const de = (chave: string) =>
    pedidos.filter((p) => `${p.method} ${p.url.replace(/^https?:\/\/[^/]+\/api/, "")}` === chave);
  return { pedidos, de };
}

export const semRede = () => new TypeError("Network request failed");
