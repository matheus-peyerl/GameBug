import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useMemo } from "react";
import { useAuth } from "@/auth/AuthProvider";

/**
 * Cache das respostas da API, um por sessão: ao sair ou trocar de usuário, tudo o que era da sessão
 * anterior some junto, inclusive uma resposta que ainda ia chegar.
 */
export function QueryProvider({ children }: { children: ReactNode }) {
  const { me } = useAuth();
  const sessao = me?.sessao.id;
  const client = useMemo(
    () => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- o cache novo é o efeito desejado da troca de sessão
    [sessao],
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
