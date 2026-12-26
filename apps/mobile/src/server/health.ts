import { t } from "@/i18n/pt-BR";

export type ServerCheck = { readonly ok: true } | { readonly ok: false; readonly mensagem: string };

/** O corpo do `GET /api/health`, ou null se não for o de um GameBug. */
function saude(texto: string): "ok" | "degraded" | null {
  try {
    const v = JSON.parse(texto) as { status?: unknown; database?: unknown } | null;
    if (v?.status === "ok" && v.database === "ok") return "ok";
    if (v?.status === "degraded") return "degraded";
  } catch {
    // Não é JSON: outro site respondeu.
  }
  return null;
}

/** Pergunta se há um GameBug em `url`. Nunca lança e sempre responde em até `timeoutMs`. */
export async function checkServer(url: string, timeoutMs = 10_000): Promise<ServerCheck> {
  const semResposta = { ok: false, mensagem: t.conexao.semResposta } as const;
  const controle = new AbortController();
  let prazo: ReturnType<typeof setTimeout> | undefined;
  const estourou = new Promise<ServerCheck>((resolve) => {
    prazo = setTimeout(() => {
      controle.abort();
      resolve(semResposta);
    }, timeoutMs);
  });
  const consulta = async (): Promise<ServerCheck> => {
    const r = await fetch(`${url}/api/health`, { signal: controle.signal, credentials: "omit" });
    if (r.status === 502) return semResposta;
    const estado = saude(await r.text());
    if (estado === "ok") return { ok: true };
    return { ok: false, mensagem: estado === "degraded" ? t.servidor.bancoFora : t.servidor.naoEGamebug };
  };
  try {
    return await Promise.race([consulta().catch(() => semResposta), estourou]);
  } finally {
    clearTimeout(prazo);
  }
}
