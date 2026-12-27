/** Resposta falsa de uma rota da API nos testes internos do app. */
export interface Falsa {
  readonly status: number;
  readonly body?: unknown;
  /** Endereço final, quando o servidor redirecionou. */
  readonly url?: string;
  readonly headers?: Readonly<Record<string, string>>;
  /** Corpo que chega aos poucos. */
  readonly fluxo?: object;
}
export interface Pedido {
  readonly url: string;
  readonly method: string;
  readonly headers: Record<string, string>;
  readonly body: unknown;
  readonly credentials: string | undefined;
}
export type Rota = Falsa | Error | ((p: Pedido) => Falsa | Error | Promise<Falsa>);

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
      body: typeof init.body === "string" ? (JSON.parse(init.body) as unknown) : (init.body ?? undefined),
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
      url: r.url ?? url,
      status: r.status,
      ok: r.status >= 200 && r.status < 300,
      body: r.fluxo ?? null,
      headers: { get: (nome: string) => r.headers?.[nome] ?? null },
      arrayBuffer: () => Promise.resolve(new TextEncoder().encode(texto).buffer),
      text: () => Promise.resolve(texto),
    };
  }) as unknown as typeof fetch;
  const de = (chave: string) =>
    pedidos.filter((p) => `${p.method} ${p.url.replace(/^https?:\/\/[^/]+\/api/, "")}` === chave);
  return { pedidos, de };
}

/** Canal ao vivo (`text/event-stream`) comandado pelo teste. */
export function canal() {
  const bytes: Uint8Array[] = [];
  let acordar = () => {};
  let fim = false;
  let cancelado = false;
  const read = async (): Promise<{ done: boolean; value?: Uint8Array }> => {
    while (bytes.length === 0 && !fim) await new Promise<void>((ok) => (acordar = ok));
    const value = bytes.shift();
    return value ? { done: false, value } : { done: true };
  };
  const cancel = () => {
    cancelado = true;
    fim = true;
    acordar();
    return Promise.resolve();
  };
  return {
    resposta: { status: 200, fluxo: { getReader: () => ({ read, cancel }) } } satisfies Falsa,
    enviar: (dados: string | Uint8Array) => {
      bytes.push(typeof dados === "string" ? new TextEncoder().encode(dados) : dados);
      acordar();
    },
    /** O servidor fecha o canal. */
    fechar: () => {
      fim = true;
      acordar();
    },
    cancelado: () => cancelado,
  };
}

/** Rota que só responde quando o teste chamar `responder`. */
export function pendente(r: Falsa) {
  let responder = () => {};
  const espera = new Promise<void>((ok) => (responder = ok));
  return { rota: () => espera.then(() => r), responder: () => responder() };
}

export const semRede = () => new TypeError("Network request failed");
