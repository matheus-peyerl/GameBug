import { t } from "@/i18n/pt-BR";

/** O computador que hospeda o emulador (o `localhost` de dentro do emulador é o próprio aparelho). */
export const SERVIDOR_PADRAO = "http://10.0.2.2:8180";

export type ServerUrl =
  { readonly ok: true; readonly url: string } | { readonly ok: false; readonly mensagem: string };

/**
 * Endereço digitado → origem (`http://host:porta`), sem barra final nem `/api`; sem esquema vale `http://`.
 * Por expressão regular, e não por `new URL`: a do React Native não valida como a do navegador.
 */
export function normalizeServerUrl(texto: string): ServerUrl {
  const invalido = { ok: false, mensagem: t.servidor.invalido } as const;
  const limpo = texto
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/i, "");
  const m = /^(?:(https?):\/\/)?([a-z0-9](?:[a-z0-9.-]*[a-z0-9])?)(?::(\d{1,5}))?$/i.exec(limpo);
  if (!m?.[2]) return invalido;
  const porta = m[3];
  if (porta !== undefined && (Number(porta) < 1 || Number(porta) > 65_535)) return invalido;
  const esquema = (m[1] ?? "http").toLowerCase();
  const padrao = esquema === "https" ? 443 : 80;
  return {
    ok: true,
    url: `${esquema}://${m[2].toLowerCase()}${porta && Number(porta) !== padrao ? `:${porta}` : ""}`,
  };
}

/** Origem de onde a resposta veio de fato, depois dos redirecionamentos (http → https, por exemplo). */
export function finalOrigin(resposta: Response, pedido: string): string {
  return /^https?:\/\/[^/]+/.exec(resposta.url)?.[0].toLowerCase() ?? pedido;
}
