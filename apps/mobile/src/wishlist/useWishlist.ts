import type { GameDetail, WishlistItem } from "@gamebug/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { useAuth } from "@/auth/AuthProvider";
import { JOGO } from "@/commerce/invalidate";

export const DESEJOS = ["desejos"] as const;

const numerar = (itens: readonly WishlistItem[]) => itens.map((i, n) => ({ ...i, posicao: n + 1 }));

/** Põe ou tira um jogo da lista. O que falhou pode ter valido: o detalhe e a lista são relidos. */
export function useWishlistToggle(jogo: GameDetail) {
  const { api } = useAuth();
  const client = useQueryClient();
  return async (colocar: boolean): Promise<void> => {
    try {
      if (colocar) await api.post("/wishlist", { jogo_id: jogo.id });
      else await api.delete(`/wishlist/${jogo.id}`);
      client.setQueryData<GameDetail>([...JOGO, jogo.slug], (d) => d && { ...d, na_lista_desejos: colocar });
    } catch (e) {
      void client.invalidateQueries({ queryKey: JOGO });
      throw e;
    } finally {
      void client.invalidateQueries({ queryKey: DESEJOS });
    }
  };
}

/** Lista de desejos da sessão, na ordem escolhida. */
export function useWishlist() {
  const { api, status } = useAuth();
  const client = useQueryClient();
  const q = useQuery({
    queryKey: DESEJOS,
    queryFn: () => api.get<WishlistItem[]>("/wishlist"),
    enabled: status === "logado",
  });
  const fila = useRef<Promise<unknown>>(Promise.resolve());
  const ultima = useRef(0);

  return {
    lista: q.data,
    erro: q.error,
    reler: q.refetch,
    /** Mostra a ordem nova na hora e grava. Se falhar, a lista volta à do servidor. */
    ordenar: async (nova: readonly WishlistItem[]): Promise<void> => {
      await client.cancelQueries({ queryKey: DESEJOS });
      client.setQueryData(DESEJOS, numerar(nova));
      // Um pedido por vez, na ordem dos arrastes: em paralelo, o mais velho poderia valer por último.
      const minha = ++ultima.current;
      const corpo = { jogo_ids: nova.map((i) => i.jogo_id) };
      const vez = fila.current.then(() => api.put("/wishlist/order", corpo));
      fila.current = vez.catch(() => undefined);
      try {
        await vez;
      } catch (e) {
        // Um arraste seguinte já grava a ordem dele: não há o que desfazer nem o que avisar.
        if (minha !== ultima.current) return;
        void client.invalidateQueries({ queryKey: DESEJOS });
        throw e;
      }
    },
    remover: async (jogoId: number): Promise<void> => {
      try {
        await api.delete(`/wishlist/${jogoId}`);
      } catch (e) {
        void client.invalidateQueries({ queryKey: DESEJOS });
        throw e;
      }
      await client.cancelQueries({ queryKey: DESEJOS });
      client.setQueryData<WishlistItem[]>(
        DESEJOS,
        (l) => l && numerar(l.filter((i) => i.jogo_id !== jogoId)),
      );
    },
  };
}
