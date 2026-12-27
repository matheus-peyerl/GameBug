import type { AppNotification, IncidentEvent, NotificationList } from "@gamebug/shared";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "@/auth/AuthProvider";
import { useConnected } from "@/incidents/Connection";
import { useForeground } from "@/lib/useForeground";
import { aoTocarNaBarra, limparBarra, mostrarNaBarra } from "./system";
import { useTopNotice } from "./TopNotices";
import { useEventStream } from "./useEventStream";
import { incluir, NOTIFICACOES, useNotifications } from "./useNotifications";

const Incidente = createContext<IncidentEvent | null>(null);

/** O último evento de incidente que o canal trouxe nesta sessão. */
export const useIncidentEvent = () => useContext(Incidente);

/** Canal ao vivo da sessão: guarda o que chega, mostra no topo e, com permissão, na barra do Android. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const sessao = useAuth().me?.sessao.id;
  const [incidente, setIncidente] = useState<{ sessao: string; evento: IncidentEvent } | null>(null);
  return (
    <Incidente.Provider value={incidente?.sessao === sessao ? (incidente?.evento ?? null) : null}>
      {children}
      {sessao !== undefined && (
        <Canal key={sessao} sessao={sessao} aoIncidente={(evento) => setIncidente({ sessao, evento })} />
      )}
    </Incidente.Provider>
  );
}

function Canal(p: { readonly sessao: string; readonly aoIncidente: (e: IncidentEvent) => void }) {
  const { sessao, aoIncidente } = p;
  const { api } = useAuth();
  const client = useQueryClient();
  const avisar = useTopNotice();
  const { abrir } = useNotifications();
  const aberto = useForeground();
  const conectado = useConnected();
  /** As que já apareceram no topo: a reconexão não repete. */
  const mostradas = useRef(new Set<string>());

  useEffect(() => {
    const toque = aoTocarNaBarra(sessao, abrir);
    return () => toque.remove();
  }, [sessao, abrir]);
  // O que ficou na barra é desta sessão: sai com ela.
  useEffect(() => () => void limparBarra().catch(() => undefined), []);

  const mostrar = (n: AppNotification) => {
    if (n.lida || mostradas.current.has(n.id)) return;
    mostradas.current.add(n.id);
    avisar({ titulo: n.titulo, mensagem: n.mensagem });
    void mostrarNaBarra(n, sessao).catch(() => undefined);
  };

  useEventStream(api, aberto && conectado, {
    onOpen: (reconexao) => {
      if (!reconexao) return;
      const antes = new Set(client.getQueryData<NotificationList>(NOTIFICACOES)?.itens.map((x) => x.id));
      void client
        .fetchQuery({
          queryKey: NOTIFICACOES,
          queryFn: () => api.get<NotificationList>("/notifications"),
        })
        // Da mais antiga para a mais nova, na ordem em que nasceram.
        .then((l) =>
          [...l.itens]
            .reverse()
            .filter((n) => !antes.has(n.id))
            .forEach(mostrar),
        )
        .catch(() => undefined);
    },
    onNotificacao: (n) => {
      incluir(client, n);
      mostrar(n);
    },
    onIncidente: aoIncidente,
  });
  return null;
}
