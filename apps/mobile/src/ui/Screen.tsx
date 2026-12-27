import type { ReactNode } from "react";
import { KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAction } from "@/lib/useAction";
import { cores, espaco } from "./theme";
import type { ScrollControl } from "./useScrollControl";

interface Props {
  readonly titulo: string;
  readonly tituloTestID?: string;
  /** false: a tela não se ajusta quando o teclado abre. */
  readonly evitarTeclado?: boolean;
  /** Puxar a tela para baixo relê os dados; o indicador some quando a promessa termina. */
  readonly aoAtualizar?: () => Promise<unknown>;
  /** Para um conteúdo que precisa rolar a tela. */
  readonly rolagem?: ScrollControl;
  readonly children: ReactNode;
}

/** Tela com título, rolagem e espaço para o teclado (o conteúdo continua alcançável com ele aberto). */
export function Screen({
  titulo,
  tituloTestID,
  evitarTeclado = true,
  aoAtualizar,
  rolagem,
  children,
}: Props) {
  const atualizacao = useAction(async () => {
    await aoAtualizar?.();
  });
  return (
    <SafeAreaView style={estilos.tela}>
      <KeyboardAvoidingView style={estilos.tela} behavior="padding" enabled={evitarTeclado}>
        <ScrollView
          contentContainerStyle={estilos.conteudo}
          keyboardShouldPersistTaps="handled"
          {...rolagem?.props}
          {...(aoAtualizar === undefined
            ? {}
            : {
                refreshControl: (
                  <RefreshControl
                    refreshing={atualizacao.ocupado}
                    onRefresh={() => void atualizacao.executar()}
                  />
                ),
              })}
        >
          <Text
            accessibilityRole="header"
            style={estilos.titulo}
            {...(tituloTestID === undefined ? {} : { testID: tituloTestID })}
          >
            {titulo}
          </Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { padding: espaco.m, gap: espaco.m },
  titulo: { color: cores.titulo, fontSize: 24, fontWeight: "700" },
});
