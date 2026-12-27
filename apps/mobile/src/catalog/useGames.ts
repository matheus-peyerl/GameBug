import type { GamesPage, GameSummary } from "@gamebug/shared";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/auth/AuthProvider";
import { useAction } from "@/lib/useAction";
import { VARIANTES } from "@/presentation/ids";
import { useVariant } from "@/presentation/useVariant";
import { type Filtros, gamesPath } from "./api";

/** Páginas que a lista mostra quando a variação `paginas` está ligada. */
const LIMITE_PAGINAS = 2;

/** Lista de jogos com rolagem infinita. `filtros` precisa ser estável (o mesmo objeto enquanto não mudar). */
export function useGames(filtros: Filtros) {
  const { api } = useAuth();
  const client = useQueryClient();
  const limitada = useVariant(VARIANTES.paginas);
  const repetida = useVariant(VARIANTES.recarga);
  const chave = useMemo(() => ["jogos", filtros] as const, [filtros]);
  /** A chave da lista que foi recarregada com a variação `recarga` ligada. */
  const [dobrada, setDobrada] = useState<unknown>(null);

  const q = useInfiniteQuery({
    queryKey: chave,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.get<GamesPage>(gamesPath(filtros, pageParam)),
    getNextPageParam: (p) => (p.pagina < p.total_paginas ? p.pagina + 1 : undefined),
    enabled: limitada !== null && repetida !== null,
  });

  const { refetch } = q;
  const recarga = useAction(
    useCallback(async () => {
      // Uma página ainda chegando pertence à lista antiga.
      await client.cancelQueries({ queryKey: chave });
      // Ainda sem lista: recomeça a primeira carga, que mostra a própria falha.
      if (client.getQueryData(chave) === undefined) {
        const { isSuccess } = await refetch();
        if (isSuccess) setDobrada(repetida ? chave : null);
        return;
      }
      const primeira = await api.get<GamesPage>(gamesPath(filtros, 1));
      client.setQueryData(chave, { pages: [primeira], pageParams: [1] });
      setDobrada(repetida ? chave : null);
    }, [api, chave, client, filtros, refetch, repetida]),
  );

  const paginas = q.data?.pages;
  const jogos = useMemo<GameSummary[]>(() => {
    // Um jogo pode mudar de página entre dois pedidos: aparece uma vez só.
    const unicos = [...new Map((paginas ?? []).flatMap((p) => p.itens).map((j) => [j.id, j])).values()];
    return dobrada === chave ? [...(paginas?.[0]?.itens ?? []), ...unicos] : unicos;
  }, [paginas, dobrada, chave]);

  // A lista avisa uma vez só que chegou ao fim: se foi durante uma releitura, a página fica pedida.
  const pedida = useRef<unknown>(null);
  const { isFetching, hasNextPage, fetchNextPage } = q;
  useEffect(() => {
    if (isFetching || pedida.current === null) return;
    const daqui = pedida.current === chave;
    pedida.current = null;
    if (daqui && hasNextPage) void fetchNextPage({ cancelRefetch: false });
  }, [isFetching, hasNextPage, fetchNextPage, chave]);

  const erroPagina = q.isFetchNextPageError;
  const parada = limitada === true && (paginas?.length ?? 0) >= LIMITE_PAGINAS;
  return {
    jogos,
    total: paginas?.[0]?.total,
    fim: q.isSuccess && !q.hasNextPage,
    carregando: q.isPending,
    carregandoMais: q.isFetchingNextPage,
    /** A lista não carregou (sem jogos na tela) ou a página seguinte falhou. */
    falhou: q.isError,
    atualizando: recarga.ocupado,
    erroAtualizar: recarga.erro,
    recarregar: () => void recarga.executar(),
    carregarMais: () => {
      if (parada || erroPagina) return;
      if (q.isFetching && !q.isFetchingNextPage) pedida.current = chave;
      else if (q.hasNextPage && !q.isFetching) {
        void q.fetchNextPage({ cancelRefetch: false });
      }
    },
    tentarDeNovo: () => void (erroPagina ? q.fetchNextPage() : q.refetch()),
  };
}
