import type { AppNotification, IncidentEvent, NotificationList } from "@gamebug/shared";
import { useQueryClient } from "@tanstack/react-query";
import { usePathname } from "expo-router";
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
  const { me, status } = useAuth();
  const sessao = me?.sessao.id;
  // O que está na barra é da sessão que acabou, até quando ela expirou com o app fechado.
  useEffect(() => {
    if (status === "anonimo") void limparBarra().catch(() => undefined);
  }, [status]);
  const [incidente, setIncidente] = useState<{ sessao: string; evento: IncidentEvent | null } | null>(null);
  return (
    <Incidente.Provider value={incidente?.sessao === sessao ? (incidente?.evento ?? null) : null}>
      {children}
      {sessao !== undefined && (
        <Canal key={sessao} sessao={sessao} aoIncidente={(evento) => setIncidente({ sessao, evento })} />
      )}
    </Incidente.Provider>
  );
}

function Canal(p: { readonly sessao: string; readonly aoIncidente: (e: IncidentEvent | null) => void }) {
  const { sessao, aoIncidente } = p;
  const { api } = useAuth();
  const client = useQueryClient();
  const avisar = useTopNotice();
  const { abrir } = useNotifications();
  const aberto = useForeground();
  const conectado = useConnected();
  /** As que já apareceram no topo: a reconexão não repete. */
  const mostradas = useRef(new Set<string>());
  /** As que já existiam quando o canal fechou; null se a lista ainda não tinha chegado. */
  const conhecidas = useRef<Set<string> | null>(null);

  // A porta de entrada (`/`) ainda vai trocar de tela: só depois dela dá para abrir a do aviso.
  const entrou = usePathname() !== "/";
  useEffect(() => {
    if (!entrou) return;
    const toque = aoTocarNaBarra(sessao, abrir);
    return () => toque.remove();
  }, [sessao, abrir, entrou]);

  const mostrar = (n: AppNotification) => {
    if (n.lida || mostradas.current.has(n.id)) return;
    mostradas.current.add(n.id);
    avisar({ titulo: n.titulo, mensagem: n.mensagem, urgente: n.tipo === "manutencao_programada" });
    void mostrarNaBarra(n, sessao).catch(() => undefined);
  };

  useEventStream(api, aberto && conectado, {
    onOpen: (reconexao) => {
      // Com o canal fechado, a manutenção pode ter sido cancelada: se ainda vale, o canal novo a manda de novo.
      aoIncidente(null);
      if (!reconexao) return;
      const antes = conhecidas.current;
      void client
        .fetchQuery({
          queryKey: NOTIFICACOES,
          queryFn: () => api.get<NotificationList>("/notifications"),
        })
        // Da mais antiga para a mais nova, na ordem em que nasceram.
        .then((l) =>
          [...l.itens]
            .reverse()
            .filter((n) => antes !== null && !antes.has(n.id))
            .forEach(mostrar),
        )
        .catch(() => undefined);
    },
    // Guardadas aqui, e não na reabertura: até lá, a lista já pode ter sido relida com as novas.
    onClose: () => {
      const l = client.getQueryData<NotificationList>(NOTIFICACOES);
      conhecidas.current = l ? new Set(l.itens.map((x) => x.id)) : null;
    },
    onNotificacao: (n) => {
      incluir(client, n);
      mostrar(n);
    },
    onIncidente: aoIncidente,
  });
  return null;
}
