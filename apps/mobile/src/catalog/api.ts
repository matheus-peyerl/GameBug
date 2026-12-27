import type { GAME_ORDERS, Plan } from "@gamebug/shared";

export type Ordem = (typeof GAME_ORDERS)[number];
export interface Filtros {
  readonly busca: string;
  readonly genero: readonly string[];
  readonly plataforma: string | null;
  readonly plano: Plan | null;
  readonly precoMax: number;
  readonly ordem: Ordem;
}

export const PRECO_MAX = 300;
export const FILTROS_PADRAO: Filtros = {
  busca: "",
  genero: [],
  plataforma: null,
  plano: null,
  precoMax: PRECO_MAX,
  ordem: "relevancia",
};

/** Caminho da listagem, só com o que não está no padrão. */
export function gamesPath(f: Filtros, pagina: number): string {
  const q: [string, string][] = [];
  if (f.busca.trim() !== "") q.push(["busca", f.busca]);
  for (const g of f.genero) q.push(["genero", g]);
  if (f.plataforma !== null) q.push(["plataforma", f.plataforma]);
  if (f.plano !== null) q.push(["plano", f.plano]);
  if (f.precoMax < PRECO_MAX) q.push(["preco_max", String(f.precoMax)]);
  if (f.ordem !== "relevancia") q.push(["ordem", f.ordem]);
  q.push(["pagina", String(pagina)]);
  return `/games?${q.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
}

export const gamePath = (slug: string) => `/games/${encodeURIComponent(slug)}`;
