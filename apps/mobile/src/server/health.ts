import { t } from "@/i18n/pt-BR";
import { withDeadline } from "@/lib/deadline";
import { finalOrigin } from "./url";

export type ServerCheck =
  { readonly ok: true; readonly url: string } | { readonly ok: false; readonly mensagem: string };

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

/**
 * Pergunta se há um GameBug em `url` e devolve o endereço final dele, se o servidor redirecionar.
 * Nunca lança e sempre responde em até `timeoutMs`.
 */
export async function checkServer(url: string, timeoutMs = 10_000): Promise<ServerCheck> {
  try {
    return await withDeadline(timeoutMs, async (signal): Promise<ServerCheck> => {
      const r = await fetch(`${url}/api/health`, { signal, credentials: "omit" });
      if (r.status === 502) return { ok: false, mensagem: t.conexao.semResposta };
      const estado = saude(await r.text());
      if (estado === "ok") return { ok: true, url: finalOrigin(r, url) };
      return { ok: false, mensagem: estado === "degraded" ? t.servidor.bancoFora : t.servidor.naoEGamebug };
    });
  } catch {
    return { ok: false, mensagem: t.conexao.semResposta };
  }
}
