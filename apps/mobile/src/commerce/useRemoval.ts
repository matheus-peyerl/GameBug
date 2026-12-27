import type { Cart, CartItem } from "@gamebug/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

interface Props {
  readonly remover: (jogoId: number) => Promise<Cart>;
  readonly aoRemover: (item: CartItem, cart: Cart) => void;
}

/**
 * Remoções do carrinho, uma de cada vez: cada resposta traz o carrinho inteiro, e uma atrasada traria de volta
 * o que já saiu. Um toque repetido no mesmo jogo é ignorado. A promessa termina com a remoção, com ou sem sucesso.
 */
export function useRemoval({ remover, aoRemover }: Props) {
  const client = useQueryClient();
  const [erro, setErro] = useState<unknown>(null);
  const pendentes = useRef(new Set<number>());
  const fila = useRef(Promise.resolve());
  // O cache é um por sessão: se ele trocou, o que esperava na fila era do usuário anterior.
  const atual = useRef<typeof client | null>(client);
  useEffect(() => {
    atual.current = client;
    pendentes.current = new Set();
    return () => {
      atual.current = null;
    };
  }, [client]);

  const executar = useCallback(
    (item: CartItem): Promise<void> => {
      const daqui = pendentes.current;
      if (daqui.has(item.jogo_id)) return fila.current;
      // O erro de uma remoção continua na tela enquanto as seguintes da fila saem.
      if (daqui.size === 0) setErro(null);
      daqui.add(item.jogo_id);
      const vale = () => atual.current === client;
      fila.current = fila.current.then(async () => {
        try {
          if (!vale()) return;
          const cart = await remover(item.jogo_id);
          if (vale()) aoRemover(item, cart);
        } catch (e) {
          if (vale()) setErro(e);
        } finally {
          daqui.delete(item.jogo_id);
        }
      });
      return fila.current;
    },
    [client, remover, aoRemover],
  );
  return { executar, erro };
}
