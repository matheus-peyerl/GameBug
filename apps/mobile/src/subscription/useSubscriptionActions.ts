import type {
  ChangePlan,
  CreateSubscription,
  Subscription,
  SubscriptionCard,
  SubscriptionResult,
  UpdateCard,
} from "@gamebug/shared";
import { useQueryClient } from "@tanstack/react-query";
import { NetworkError } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";
import { ASSINATURA, invalidateAccess } from "@/commerce/invalidate";

/** As ações da assinatura. A resposta vai para o cache, e o que depende do acesso é relido. */
export function useSubscriptionActions() {
  const { api } = useAuth();
  const client = useQueryClient();

  const gravar = async (acao: () => Promise<Subscription | SubscriptionResult>): Promise<void> => {
    // Uma leitura que começou antes traria a assinatura antiga por cima da nova.
    await client.cancelQueries({ queryKey: ASSINATURA });
    try {
      const r = await acao();
      client.setQueryData<Subscription>(ASSINATURA, "assinatura" in r ? r.assinatura : r);
    } catch (e) {
      // Sem resposta, a ação pode ter valido: a tela só libera outro toque depois de reler.
      if (e instanceof NetworkError) await client.invalidateQueries({ queryKey: ASSINATURA });
      throw e;
    } finally {
      void invalidateAccess(client);
    }
  };

  return {
    assinar: (corpo: CreateSubscription) =>
      gravar(() => api.post<SubscriptionResult>("/subscription", corpo)),
    mudarPlano: (corpo: ChangePlan) => gravar(() => api.patch<SubscriptionResult>("/subscription", corpo)),
    cancelar: () => gravar(() => api.delete<Subscription>("/subscription")),
    reativar: () => gravar(() => api.post<Subscription>("/subscription/reactivate")),
    trocarCartao: (cartao: SubscriptionCard) =>
      gravar(() => api.put<SubscriptionResult>("/subscription/card", { cartao } satisfies UpdateCard)),
    pagarAgora: () => gravar(() => api.post<SubscriptionResult>("/subscription/retry")),
  };
}
