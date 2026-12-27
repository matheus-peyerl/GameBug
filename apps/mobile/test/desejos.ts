import type { WishlistItem } from "@gamebug/shared";

export const desejo = (n: number, extra: Partial<WishlistItem> = {}): WishlistItem => ({
  jogo_id: n,
  slug: `jogo-${n}`,
  nome: `Jogo ${n}`,
  posicao: n,
  preco: 79.9,
  preco_original: null,
  em_promocao: false,
  adicionado_em: "2026-01-08T12:00:00.000Z",
  ...extra,
});
/** Lista na ordem dos ids. */
export const desejos = (...ids: number[]) => ids.map((id, i) => desejo(id, { posicao: i + 1 }));
