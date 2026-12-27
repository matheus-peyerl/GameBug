import type { AddCartItem, Cart, PatchCartItem, Renew } from "@gamebug/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NetworkError } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";

export const CARRINHO = ["carrinho"] as const;
/** Ligada pela variação `carrinhoVolta`: as leituras mostram o carrinho sem itens até a próxima ação. */
export const CARRINHO_RESUMIDO = ["carrinho-resumido"] as const;

export const resumir = (cart: Cart): Cart => ({
  ...cart,
  itens: [],
  quantidade: 0,
  subtotal: 0,
  cupom: null,
  desconto_cupom: 0,
  total: 0,
  aviso_cupom: null,
});

/** Carrinho da sessão e as ações que o mudam. A resposta de cada ação vai direto para o cache. */
export function useCart() {
  const { api, status } = useAuth();
  const client = useQueryClient();
  const q = useQuery({
    queryKey: CARRINHO,
    queryFn: async () => {
      const cart = await api.get<Cart>("/cart");
      return client.getQueryData(CARRINHO_RESUMIDO) === true ? resumir(cart) : cart;
    },
    enabled: status === "logado",
  });

  const gravar = async (acao: () => Promise<Cart>): Promise<Cart> => {
    // Uma leitura que começou antes traria o carrinho antigo por cima do novo.
    await client.cancelQueries({ queryKey: CARRINHO });
    try {
      const cart = await acao();
      client.removeQueries({ queryKey: CARRINHO_RESUMIDO });
      client.setQueryData(CARRINHO, cart);
      return cart;
    } catch (e) {
      // Sem resposta, a ação pode ter valido: relê antes que a pessoa tente de novo.
      if (e instanceof NetworkError) void client.invalidateQueries({ queryKey: CARRINHO });
      throw e;
    }
  };

  return {
    cart: q.data,
    erro: q.error,
    recarregar: q.refetch,
    adicionar: (jogoId: number) =>
      gravar(() => api.post<Cart>("/cart/items", { jogo_id: jogoId } satisfies Partial<AddCartItem>)),
    alugar: (jogoId: number, dias: number, inicio: string) =>
      gravar(() =>
        api.post<Cart>("/cart/items", {
          jogo_id: jogoId,
          tipo: "aluguel",
          dias,
          inicio,
        } satisfies AddCartItem),
      ),
    renovar: (aluguelId: string, dias: number) =>
      gravar(() =>
        api.post<Cart>(`/rentals/${encodeURIComponent(aluguelId)}/renew`, { dias } satisfies Renew),
      ),
    alterar: (jogoId: number, corpo: PatchCartItem) =>
      gravar(() => api.patch<Cart>(`/cart/items/${jogoId}`, corpo)),
    remover: (jogoId: number) => gravar(() => api.delete<Cart>(`/cart/items/${jogoId}`)),
    aplicarCupom: (codigo: string) => gravar(() => api.post<Cart>("/cart/coupon", { codigo })),
    removerCupom: () => gravar(() => api.delete<Cart>("/cart/coupon")),
  };
}
