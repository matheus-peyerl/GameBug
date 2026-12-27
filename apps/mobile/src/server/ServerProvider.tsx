import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

const CHAVE = "gb_servidor";

export interface ServerValue {
  /** Ainda lendo o endereço guardado. */
  readonly carregando: boolean;
  readonly url: string | null;
  readonly salvar: (url: string) => Promise<void>;
}

const Contexto = createContext<ServerValue | null>(null);

export function useServer(): ServerValue {
  const v = useContext(Contexto);
  if (!v) throw new Error("useServer fora do ServerProvider");
  return v;
}

/** Endereço do GameBug escolhido na tela "Servidor", guardado no aparelho. */
export function ServerProvider({ children }: { children: ReactNode }) {
  const [url, setUrl] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(CHAVE)
      .then(setUrl, () => undefined)
      .finally(() => setCarregando(false));
  }, []);

  const salvar = useCallback(async (nova: string) => {
    await AsyncStorage.setItem(CHAVE, nova);
    setUrl(nova);
  }, []);

  const valor = useMemo(() => ({ carregando, url, salvar }), [carregando, url, salvar]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
