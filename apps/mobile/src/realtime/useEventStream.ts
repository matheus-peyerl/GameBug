import type { AppNotification, IncidentEvent } from "@gamebug/shared";
import { useEffect, useRef } from "react";
import { type Api, ApiError } from "@/api/client";
import { createSseParser } from "./sse";

export interface StreamHandlers {
  /** O canal abriu. `reconexao`: não é a primeira abertura. */
  readonly onOpen: (reconexao: boolean) => void;
  /** Um canal que estava aberto fechou (queda, segundo plano ou sem rede). */
  readonly onClose: () => void;
  readonly onNotificacao: (n: AppNotification) => void;
  readonly onIncidente: (e: IncidentEvent) => void;
}

/** Espera antes de reabrir um canal que caiu. */
const NOVA_TENTATIVA_MS = 3000;
/** O servidor manda um `: ping` a cada 15 s: sem nada por este tempo, a conexão morreu sem avisar. */
const SILENCIO_MS = 40_000;

const pausa = (ms: number, signal: AbortSignal) =>
  new Promise<void>((ok) => {
    const id = setTimeout(ok, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(id);
      ok();
    });
  });

/**
 * Mantém o canal ao vivo aberto enquanto `ativo`. Caiu ou ficou mudo, confere a sessão (o que renova o token)
 * e reabre com `Last-Event-ID`, a partir do último evento recebido. Com a sessão encerrada, para.
 */
export function useEventStream(api: Api, ativo: boolean, handlers: StreamHandlers): void {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });
  // Sobrevivem a uma ida ao segundo plano: a volta é uma reconexão.
  const aberturas = useRef(0);
  const ultimo = useRef("");

  useEffect(() => {
    if (!ativo) return;
    const fim = new AbortController();

    const receber = createEventos(ref, ultimo);
    const uma = async () => {
      const conexao = new AbortController();
      const cortar = () => conexao.abort();
      fim.signal.addEventListener("abort", cortar);
      let mudo = setTimeout(cortar, SILENCIO_MS);
      let abriu = false;
      try {
        const leitor = (
          await api.stream("/notifications/stream", ultimo.current, conexao.signal)
        ).getReader();
        conexao.signal.addEventListener("abort", () => void leitor.cancel().catch(() => undefined));
        if (conexao.signal.aborted) return void leitor.cancel().catch(() => undefined);
        abriu = true;
        ref.current.onOpen(aberturas.current++ > 0);
        const texto = new TextDecoder();
        const ler = createSseParser(receber);
        for (;;) {
          const { done, value } = await leitor.read();
          if (done || fim.signal.aborted) return;
          clearTimeout(mudo);
          mudo = setTimeout(cortar, SILENCIO_MS);
          ler(texto.decode(value, { stream: true }));
        }
      } finally {
        clearTimeout(mudo);
        fim.signal.removeEventListener("abort", cortar);
        if (abriu) ref.current.onClose();
      }
    };

    void (async () => {
      while (!fim.signal.aborted) {
        await uma().catch(() => undefined);
        // Só reabre com a sessão viva e o servidor de pé; até lá, tenta de novo no mesmo ritmo.
        for (let viva = false; !viva && !fim.signal.aborted;) {
          await pausa(NOVA_TENTATIVA_MS, fim.signal);
          if (fim.signal.aborted) return;
          try {
            await api.get("/auth/me");
            viva = true;
          } catch (e) {
            if (e instanceof ApiError && e.status === 401) return;
          }
        }
      }
    })();
    return () => fim.abort();
  }, [api, ativo]);
}

function createEventos(
  ref: { readonly current: StreamHandlers },
  ultimo: { current: string },
): Parameters<typeof createSseParser>[0] {
  return ({ id, tipo, dados }) => {
    if (id) ultimo.current = id;
    let corpo: unknown;
    try {
      corpo = JSON.parse(dados);
    } catch {
      return;
    }
    if (tipo === "notificacao") ref.current.onNotificacao(corpo as AppNotification);
    else if (tipo === "incidente") ref.current.onIncidente(corpo as IncidentEvent);
  };
}
