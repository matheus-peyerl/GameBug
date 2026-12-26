import type { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { cores, espaco } from "./theme";

interface Props {
  readonly titulo: string;
  readonly tituloTestID?: string;
  /** false: a tela não se ajusta quando o teclado abre. */
  readonly evitarTeclado?: boolean;
  readonly children: ReactNode;
}

/** Tela com título, rolagem e espaço para o teclado (o conteúdo continua alcançável com ele aberto). */
export function Screen({ titulo, tituloTestID, evitarTeclado = true, children }: Props) {
  return (
    <SafeAreaView style={estilos.tela}>
      <KeyboardAvoidingView style={estilos.tela} behavior="padding" enabled={evitarTeclado}>
        <ScrollView contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">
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
