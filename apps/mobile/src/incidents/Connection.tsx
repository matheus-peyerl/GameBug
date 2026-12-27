import type { Cart } from "@gamebug/shared";
import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from "expo-network";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "@/auth/AuthProvider";
import { CARRINHO, CARRINHO_RESUMIDO, resumir } from "@/commerce/useCart";
import { useForeground } from "@/lib/useForeground";
import { VARIANTES } from "@/presentation/ids";
import { useVariant } from "@/presentation/useVariant";

const Conectado = createContext(true);

/** false sem nenhuma rede (modo avião). Uma rede sem internet conta: o GameBug pode estar nela. */
export const useConnected = () => useContext(Conectado);

/** Acompanha a rede e as idas ao segundo plano. Em cada volta, relê a sessão e os dados da tela. */
export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [conectado, setConectado] = useState(true);
  useEffect(() => {
    let vivo = true;
    // Só um "não" explícito: sem saber, vale o que as chamadas disserem.
    const ler = (e: NetworkState) => vivo && setConectado(e.isConnected !== false);
    void getNetworkStateAsync().then(ler, () => undefined);
    const escuta = addNetworkStateListener(ler);
    return () => {
      vivo = false;
      escuta.remove();
    };
  }, []);
  const sessao = useAuth().me?.sessao.id;
  return (
    <Conectado.Provider value={conectado}>
      {sessao !== undefined && <Releitura key={sessao} conectado={conectado} />}
      {children}
    </Conectado.Provider>
  );
}

function Releitura({ conectado }: { readonly conectado: boolean }) {
  const { recarregar } = useAuth();
  const client = useQueryClient();
  const aberto = useForeground();
  const resumido = useVariant(VARIANTES.carrinhoVolta);
  const antes = useRef({ conectado, aberto });

  useEffect(() => {
    const voltou = (conectado && !antes.current.conectado) || (aberto && !antes.current.aberto);
    const reabriu = aberto && !antes.current.aberto;
    antes.current = { conectado, aberto };
    if (!voltou || !conectado || !aberto) return;
    if (reabriu && resumido) {
      client.setQueryData(CARRINHO_RESUMIDO, true);
      client.setQueryData<Cart>(CARRINHO, (c) => c && resumir(c));
    }
    void recarregar();
    void client.invalidateQueries();
  }, [conectado, aberto, resumido, client, recarregar]);
  return null;
}
