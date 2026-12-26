import type { Library, Rental, Subscription } from "@gamebug/shared";
import { useQuery } from "@tanstack/react-query";
import { type Api, ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";
import { ALUGUEIS, ASSINATURA, BIBLIOTECA } from "@/commerce/invalidate";

/** Comprados e jogos do plano. */
export function useLibrary() {
  const { api } = useAuth();
  return useQuery({ queryKey: BIBLIOTECA, queryFn: () => api.get<Library>("/library") });
}

export function useRentals() {
  const { api } = useAuth();
  return useQuery({ queryKey: ALUGUEIS, queryFn: () => api.get<Rental[]>("/rentals") });
}

/** A assinatura atual; quem nunca assinou recebe 404, que aqui vira `null`. */
async function lerAssinatura(api: Api): Promise<Subscription | null> {
  try {
    return await api.get<Subscription>("/subscription");
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export function useSubscription(enabled = true) {
  const { api, status } = useAuth();
  return useQuery({
    queryKey: ASSINATURA,
    queryFn: () => lerAssinatura(api),
    enabled: enabled && status === "logado",
  });
}
