import { Modal, StyleSheet, Text, View } from "react-native";
import { errorMessage } from "@/api/errors";
import { t } from "@/i18n/pt-BR";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";

interface Props {
  readonly texto: string;
  readonly erro: unknown;
  readonly ocupado: boolean;
  readonly aoConfirmar: () => void;
  readonly aoFechar: () => void;
  /** O que o Voltar do Android faz. */
  readonly aoVoltar: () => void;
}

/** "Cancelar assinatura?". Só fecha pelos botões, pelo Voltar do Android ou quando o cancelamento vale. */
export function CancelDialog({ texto, erro, ocupado, aoConfirmar, aoFechar, aoVoltar }: Props) {
  return (
    <Modal
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={aoVoltar}
    >
      <View style={estilos.fundo}>
        <View accessibilityViewIsModal style={estilos.caixa}>
          <Text accessibilityRole="header" style={estilos.titulo}>
            {t.assinatura.dialogoTitulo}
          </Text>
          <Texto>{texto}</Texto>
          {erro !== null && <Notice tipo="erro" texto={errorMessage(erro)} />}
          <Button
            rotulo={t.assinatura.cancelar}
            testID="assinatura-dialogo-confirmar"
            ocupado={ocupado}
            onPress={aoConfirmar}
          />
          <Button
            tipo="link"
            rotulo={t.assinatura.dialogoVoltar}
            testID="assinatura-dialogo-voltar"
            onPress={aoFechar}
          />
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fundo: { flex: 1, justifyContent: "center", padding: espaco.g, backgroundColor: "rgba(2, 6, 23, 0.7)" },
  caixa: {
    gap: espaco.m,
    padding: espaco.g,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 12,
    backgroundColor: cores.fundo,
  },
  titulo: { color: cores.titulo, fontSize: 20, fontWeight: "700" },
});
