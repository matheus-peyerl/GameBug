import { CLIENT_HEADER, type LoginResponse, type ProblemDetails } from "@gamebug/shared";
import { sessionStore } from "@/auth/session-store";
import { withDeadline } from "@/lib/deadline";
import { finalOrigin } from "@/server/url";

/** Erro de uma chamada à API, com o Problem Details (RFC 9457) devolvido pelo servidor. */
export class ApiError extends Error {
  override readonly name = "ApiError";
  constructor(
    readonly status: number,
    readonly problem: ProblemDetails,
  ) {
    super(problem.detail || problem.title);
  }
}

/** Sem resposta do servidor (sem rede, desligado ou 502 do proxy). A ação pode ter sido gravada ou não. */
export class NetworkError extends Error {
  override readonly name = "NetworkError";
  constructor() {
    super("Sem resposta do servidor.");
  }
}

/**
 * O servidor redirecionou para outro endereço. O Android não repassa o token no redirecionamento: seguir
 * em frente daria 401 e encerraria uma sessão válida.
 */
export class ServerMovedError extends Error {
  override readonly name = "ServerMovedError";
  constructor(readonly endereco: string) {
    super(`O servidor mudou para ${endereco}.`);
  }
}

/** Acima do pior atraso que o próprio GameBug simula (10 s no incidente de lentidão). */
const PRAZO_MS = 30_000;

export interface Api {
  get<T>(path: string): Promise<T>;
  post<T = void>(path: string, body?: unknown, headers?: Record<string, string>): Promise<T>;
  patch<T = void>(path: string, body: unknown): Promise<T>;
  put<T = void>(path: string, body: unknown): Promise<T>;
  delete<T = void>(path: string): Promise<T>;
}

/** Rotas em que um 401 é a resposta final: não faz sentido renovar o token. */
const SEM_RENOVACAO = ["/auth/login", "/auth/logout", "/auth/register", "/auth/confirm", "/auth/password"];

interface Resposta {
  readonly status: number;
  readonly corpo: unknown;
}

function erro({ status, corpo }: Resposta): ApiError {
  const ehProblema = typeof corpo === "object" && corpo !== null && "status" in corpo && "title" in corpo;
  return new ApiError(
    status,
    ehProblema ? (corpo as ProblemDetails) : { type: "about:blank", title: "Erro", status, detail: "" },
  );
}

/**
 * Chamadas à API de um servidor, com a sessão guardada para ele. Num 401, renova o token uma vez e repete.
 * Só um 401 da renovação encerra a sessão (`aoExpirar`): sem rede ou com 5xx, ela pode estar viva.
 */
export function createApi({ servidor, aoExpirar }: { servidor: string; aoExpirar: () => void }): Api {
  async function enviar(
    method: string,
    path: string,
    body: unknown,
    token?: string,
    extras?: Record<string, string>,
  ): Promise<Resposta> {
    let r: Response;
    let texto: string;
    try {
      [r, texto] = await withDeadline(PRAZO_MS, async (signal) => {
        const resposta = await fetch(`${servidor}/api${path}`, {
          method,
          signal,
          credentials: "omit",
          headers: {
            ...extras,
            Accept: "application/json",
            [CLIENT_HEADER]: "mobile",
            ...(body === undefined ? {} : { "Content-Type": "application/json" }),
            ...(token === undefined ? {} : { Authorization: `Bearer ${token}` }),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        return [resposta, await resposta.text()] as const;
      });
    } catch {
      throw new NetworkError();
    }
    const origem = finalOrigin(r, servidor);
    if (origem !== servidor) throw new ServerMovedError(origem);
    if (r.status === 502) throw new NetworkError();
    let corpo: unknown;
    try {
      corpo = texto ? JSON.parse(texto) : undefined;
    } catch {
      corpo = undefined;
    }
    return { status: r.status, corpo };
  }

  /** Encerra a sessão do token recusado; se a guardada já é outra (login novo), não mexe nela. */
  async function encerrar(access: string): Promise<void> {
    if ((await sessionStore.ler(servidor))?.access !== access) return;
    await sessionStore.apagar();
    aoExpirar();
  }

  /** Token de acesso → o que a renovação pôs no lugar dele. */
  const sucessor = new Map<string, string>();
  /** Se `novo` é da mesma sessão de `antigo`, e não de outro login. */
  function mesmaSessao(antigo: string, novo: string): boolean {
    let t: string | undefined = antigo;
    while (t !== undefined && t !== novo) t = sucessor.get(t);
    return t === novo;
  }

  let renovando: Promise<string | null> | null = null;

  /** O token de acesso novo, ou null se a sessão acabou. Uma renovação por vez. */
  function renovar(): Promise<string | null> {
    renovando ??= (async () => {
      const atual = await sessionStore.ler(servidor);
      if (!atual) return null;
      const r = await enviar("POST", "/auth/refresh", { refresh_token: atual.refresh });
      // Saiu ou trocou de servidor durante a renovação: a resposta não pode ressuscitar a sessão.
      if ((await sessionStore.ler(servidor))?.refresh !== atual.refresh) return null;
      if (r.status === 401) {
        await encerrar(atual.access);
        return null;
      }
      if (r.status !== 200) throw erro(r);
      const novo = r.corpo as LoginResponse;
      await sessionStore.gravar({
        servidor,
        access: novo.access_token,
        refresh: novo.refresh_token ?? atual.refresh,
      });
      sucessor.set(atual.access, novo.access_token);
      return novo.access_token;
    })().finally(() => {
      renovando = null;
    });
    return renovando;
  }

  async function chamar<T>(
    method: string,
    path: string,
    body?: unknown,
    extras?: Record<string, string>,
  ): Promise<T> {
    const token = (await sessionStore.ler(servidor))?.access;
    let r = await enviar(method, path, body, token, extras);
    if (r.status === 401 && token !== undefined && !SEM_RENOVACAO.some((p) => path.startsWith(p))) {
      // Outra chamada pode ter renovado enquanto esta esperava: aí basta repetir com o token atual.
      const atual = (await sessionStore.ler(servidor))?.access;
      const novo = atual !== undefined && atual !== token ? atual : await renovar();
      // Se outra pessoa entrou, a ação era da sessão anterior: não se repete na dela.
      if (novo !== null && mesmaSessao(token, novo)) {
        r = await enviar(method, path, body, novo, extras);
        if (r.status === 401) await encerrar(novo);
      }
    }
    if (r.status < 200 || r.status >= 300) throw erro(r);
    return r.corpo as T;
  }

  return {
    get: (path) => chamar("GET", path),
    post: (path, body, headers) => chamar("POST", path, body, headers),
    patch: (path, body) => chamar("PATCH", path, body),
    put: (path, body) => chamar("PUT", path, body),
    delete: (path) => chamar("DELETE", path),
  };
}
