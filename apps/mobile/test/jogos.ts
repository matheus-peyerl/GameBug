import type { GameDetail, GamesPage, GameSummary } from "@gamebug/shared";
import { act, fireEvent, screen } from "@testing-library/react-native";
import { ok } from "./app";

export const jogo = (id: number, extra: Partial<GameSummary> = {}): GameSummary => ({
  id,
  slug: `jogo-${id}`,
  nome: `Jogo ${id}`,
  generos: [{ id: "acao", nome: "Ação" }],
  plataformas: [{ id: "pc", nome: "PC" }],
  classificacao: "L",
  preco: 79.9,
  preco_promocional: null,
  em_promocao: false,
  nota: 4.5,
  total_avaliacoes: 2,
  ...extra,
});

/** Página `pagina` de um catálogo de `total` jogos, de 12 em 12. */
export function pagina(n: number, total = 40): GamesPage {
  const ids = Array.from({ length: Math.min(12, total - (n - 1) * 12) }, (_, i) => (n - 1) * 12 + i + 1);
  return {
    itens: ids.map((id) => jogo(id)),
    pagina: n,
    tamanho: 12,
    total,
    total_paginas: Math.ceil(total / 12),
  };
}

export const CATALOGO = {
  "GET /games?pagina=1": ok(pagina(1)),
  "GET /games?pagina=2": ok(pagina(2)),
  "GET /games?pagina=3": ok(pagina(3)),
  "GET /games?pagina=4": ok(pagina(4)),
  "GET /genres": ok([
    { id: "acao", nome: "Ação" },
    { id: "rpg", nome: "RPG" },
  ]),
  "GET /platforms": ok([
    { id: "pc", nome: "PC" },
    { id: "console", nome: "Console" },
  ]),
};

export const DETALHE: GameDetail = {
  ...jogo(3, { nome: "Vale dos Ecos", slug: "vale-dos-ecos" }),
  descricao: "Um vale que repete tudo.",
  lancamento: "2025-03-10T00:00:00.000Z",
  aluguel: { dias_3: 9.9, dias_7: 14.9, dias_14: 24.9 },
  planos: ["premium"],
  promocao_termina_em: null,
  destaque: false,
  na_biblioteca: false,
  na_lista_desejos: false,
  incluso_na_assinatura: false,
  aluguel_atual: null,
};

type Host = ReturnType<typeof screen.getByText>;
const achar = (p: (props: Record<string, unknown>) => boolean): Host => {
  const [el] = screen.container.queryAll((e) => p(e.props));
  if (!el) throw new Error("Elemento não encontrado");
  return el;
};

/** Escolhe uma opção de um seletor nativo pelo rótulo dele. */
export async function escolher(rotulo: string, opcao: string) {
  type Item = { label: string; contentDescription: string };
  const seletor = achar(
    (p) => (p.items as Item[] | undefined)?.[0]?.contentDescription?.startsWith(`${rotulo}: `) ?? false,
  );
  const position = (seletor.props.items as Item[]).findIndex((i) => i.label.replace(/\s/g, " ") === opcao);
  if (position < 0) throw new Error(`Opção inexistente: ${opcao}`);
  await fireEvent(seletor, "select", { nativeEvent: { position } });
}

const lista = () => achar((p) => p.refreshControl !== undefined && typeof p.onScroll === "function");

/** Os jogos que a lista tem, na ordem (as linhas fora da tela podem não estar desenhadas). */
export const jogosDaLista = () => lista().props.data as GameSummary[];

/** Chega ao fim do que já está carregado: sem medidas de tela, o aviso do `FlatList` é dado aqui. */
export const rolar = () => fireEvent(lista(), "endReached", { distanceFromEnd: 0 });

/** Puxa a lista para baixo (atualizar). O `RefreshControl` dos testes não guarda o evento: ele vem da lista. */
export async function puxar() {
  const { props } = lista().props.refreshControl as { props: { onRefresh: () => void } };
  await act(() => props.onRefresh());
}
