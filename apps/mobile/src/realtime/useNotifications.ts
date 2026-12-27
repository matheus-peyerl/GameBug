import type { AppNotification, NotificationList } from "@gamebug/shared";
import { type QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useCallback } from "react";
import { useAuth } from "@/auth/AuthProvider";
import { appPath } from "./links";

export const NOTIFICACOES = ["notificacoes"] as const;
/** A API devolve as 50 mais novas: a lista guardada não passa disso. */
const LIMITE = 50;

/** Põe na lista guardada uma notificação que chegou ao vivo; sem lista ainda, relê. */
export function incluir(client: QueryClient, n: AppNotification): void {
  if (!client.getQueryData(NOTIFICACOES)) {
    void client.invalidateQueries({ queryKey: NOTIFICACOES });
    return;
  }
  client.setQueryData<NotificationList>(NOTIFICACOES, (l) => {
    if (!l) return l;
    const antiga = l.itens.find((x) => x.id === n.id);
    const soma = (n.lida ? 0 : 1) - (antiga && !antiga.lida ? 1 : 0);
    return {
      itens: [n, ...l.itens.filter((x) => x.id !== n.id)].slice(0, LIMITE),
      nao_lidas: Math.max(0, l.nao_lidas + soma),
    };
  });
}

/** Marca uma (ou todas, com null) como lida na lista guardada. */
function marcar(l: NotificationList | undefined, id: string | null): NotificationList | undefined {
  if (!l) return l;
  const alvo = (x: AppNotification) => !x.lida && (id === null || x.id === id);
  return {
    itens: l.itens.map((x) => (alvo(x) ? { ...x, lida: true } : x)),
    nao_lidas: id === null ? 0 : Math.max(0, l.nao_lidas - l.itens.filter(alvo).length),
  };
}

export function useNotifications() {
  const { api, status } = useAuth();
  const client = useQueryClient();
  const q = useQuery({
    queryKey: NOTIFICACOES,
    queryFn: () => api.get<NotificationList>("/notifications"),
    enabled: status === "logado",
  });
  // Mostra como lida na hora; se o servidor não gravou, a releitura desfaz.
  const ler = useCallback(
    async (id: string | null) => {
      // Sem lista ainda, não há o que mostrar como lido: ela é relida depois de gravar.
      const temLista = client.getQueryData(NOTIFICACOES) !== undefined;
      if (temLista) {
        await client.cancelQueries({ queryKey: NOTIFICACOES });
        client.setQueryData<NotificationList>(NOTIFICACOES, (l) => marcar(l, id));
      }
      try {
        await api.post(
          id === null ? "/notifications/read-all" : `/notifications/${encodeURIComponent(id)}/read`,
        );
        if (!temLista) void client.invalidateQueries({ queryKey: NOTIFICACOES });
      } catch {
        void client.invalidateQueries({ queryKey: NOTIFICACOES });
      }
    },
    [api, client],
  );
  /** Marca como lida e abre a tela do link, se houver. */
  const abrir = useCallback(
    (id: string, link: string | null) => {
      void ler(id);
      const tela = appPath(link);
      if (tela !== null) router.navigate(tela);
    },
    [ler],
  );
  return { lista: q.data, erro: q.error, reler: q.refetch, marcarTodas: () => void ler(null), abrir };
}
