import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/auth/AuthProvider";
import { cores, espaco } from "./theme";

const DURACAO_MS = 4000;
const Contexto = createContext<(texto: string) => void>(() => undefined);

/** Mostra um aviso curto embaixo da tela, que some sozinho. */
export const useSnackbar = () => useContext(Contexto);

export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<{ texto: string; sessao: string | undefined } | null>(null);
  const { bottom } = useSafeAreaInsets();
  const sessao = useAuth().me?.sessao.id;
  // O aviso é da sessão em que a ação começou: se outra pessoa entrou enquanto isso, ele não aparece.
  const mostrar = useCallback((texto: string) => setAviso({ texto, sessao }), [sessao]);

  useEffect(() => {
    if (!aviso) return;
    const id = setTimeout(() => setAviso(null), DURACAO_MS);
    return () => clearTimeout(id);
  }, [aviso]);

  return (
    <Contexto.Provider value={mostrar}>
      {children}
      {aviso?.sessao === sessao && aviso && (
        <View pointerEvents="none" style={[estilos.area, { bottom: bottom + 64 }]}>
          <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={estilos.texto}>
            {aviso.texto}
          </Text>
        </View>
      )}
    </Contexto.Provider>
  );
}

const estilos = StyleSheet.create({
  area: { position: "absolute", left: espaco.m, right: espaco.m },
  texto: {
    padding: espaco.m,
    borderRadius: 8,
    backgroundColor: cores.texto,
    color: cores.painel,
    fontSize: 14,
  },
});
