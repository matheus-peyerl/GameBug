import { type Cart, cartSchema, type CheckoutRequest, type Order } from "@gamebug/shared";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useRef, useState } from "react";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";
import { invalidateAccess } from "./invalidate";
import { CARRINHO } from "./useCart";

export type DadosCheckout = Omit<CheckoutRequest, "total_esperado">;

/** Quanto a tela ainda espera, com a variação `envio`, antes de abrir o pedido. */
const ESPERA_ENVIO_MS = 1000;

interface Opcoes {
  readonly cart: Cart;
  /** Variação `envio`. */
  readonly livre: boolean;
  /** Assim que o servidor cria o pedido: dali em diante o carrinho vazio não é novidade. */
  readonly aoCriar: () => void;
  readonly aoConcluir: (pedido: Order) => void;
  readonly aoFalhar: (e: unknown) => void;
}

/** Envio do pagamento: um de cada vez, com a mesma chave até o servidor recusar a tentativa. */
export function useCheckout({ cart, livre, aoCriar, aoConcluir, aoFalhar }: Opcoes) {
  const { api } = useAuth();
  const client = useQueryClient();
  const ocupado = useRef(false);
  const criado = useRef(false);
  const chave = useRef<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const pagar = async (dados: DadosCheckout): Promise<void> => {
    if (criado.current && !livre) return;
    if (ocupado.current && !livre) return;
    ocupado.current = true;
    setEnviando(true);
    const key = livre ? randomUUID() : (chave.current ??= randomUUID());
    try {
      const pedido = await api.post<Order>(
        "/checkout",
        { ...dados, total_esperado: cart.total },
        { "Idempotency-Key": key },
      );
      if (criado.current) return;
      criado.current = true;
      aoCriar();
      if (livre) await new Promise((ok) => setTimeout(ok, ESPERA_ENVIO_MS));
      aoConcluir(pedido);
      client.setQueryData<Cart>(CARRINHO, {
        ...cart,
        itens: [],
        quantidade: 0,
        subtotal: 0,
        cupom: null,
        desconto_cupom: 0,
        total: 0,
        aviso_cupom: null,
      });
      void client.invalidateQueries({ queryKey: ["pedidos"] });
      void invalidateAccess(client);
    } catch (e) {
      if (criado.current) return;
      // Só um 4xx encerra a tentativa. Sem resposta ou com 5xx, o pedido pode existir: a mesma chave o devolve.
      if (e instanceof ApiError && e.status < 500) chave.current = null;
      if (e instanceof ApiError && e.status === 409) {
        const novo = cartSchema.safeParse((e.problem as { carrinho?: unknown }).carrinho);
        if (novo.success) client.setQueryData(CARRINHO, novo.data);
        else void client.invalidateQueries({ queryKey: CARRINHO });
      }
      aoFalhar(e);
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  };
  return { pagar, enviando };
}
