import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { t } from "@/i18n/pt-BR";
import { Button } from "./Button";
import { cores, espaco } from "./theme";

interface Props {
  readonly titulo: string;
  readonly aoFechar: () => void;
  readonly children: ReactNode;
}

/** Painel que sobe de baixo. Fecha no "Fechar", num toque fora dele ou com o Voltar do Android. */
export function BottomSheet({ titulo, aoFechar, children }: Props) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={aoFechar}
    >
      <View style={estilos.tudo}>
        <Pressable accessible={false} style={estilos.fora} onPress={aoFechar} />
        <View accessibilityViewIsModal style={estilos.painel}>
          <View style={estilos.topo}>
            <Text accessibilityRole="header" style={estilos.titulo}>
              {titulo}
            </Text>
            <Button tipo="link" rotulo={t.jogos.fechar} onPress={aoFechar} />
          </View>
          <ScrollView contentContainerStyle={[estilos.conteudo, { paddingBottom: bottom + espaco.m }]}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  tudo: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(2, 6, 23, 0.7)" },
  fora: { flex: 1, minHeight: 48 },
  painel: {
    flexShrink: 1,
    maxHeight: "85%",
    backgroundColor: cores.fundo,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  topo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: espaco.m,
    paddingTop: espaco.p,
  },
  titulo: { color: cores.titulo, fontSize: 20, fontWeight: "700" },
  conteudo: { paddingHorizontal: espaco.m, gap: espaco.m },
});
