import type { Href } from "expo-router";

/** A tela do app para o link de uma notificação, que vem com o caminho do site; null se não há uma. */
export function appPath(link: string | null): Href | null {
  if (link === null) return null;
  const pedido = /^\/pedidos\/([^/?]+)$/.exec(link);
  if (pedido) return `/pedido/${pedido[1]!}`;
  const jogo = /^\/jogos\/([^/?]+)$/.exec(link);
  if (jogo) return `/jogo/${jogo[1]!}`;
  if (link === "/assinatura") return link;
  if (link === "/biblioteca?aba=alugados") return link;
  return null;
}
