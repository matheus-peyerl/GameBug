import { StyleSheet, Text } from "react-native";
import { cores, espaco } from "./theme";

interface Props {
  readonly tipo: "erro" | "sucesso" | "info";
  readonly texto: string;
  readonly testID?: string;
}

/** Mensagem anunciada pelo leitor de tela assim que aparece. */
export function Notice({ tipo, texto, testID }: Props) {
  return (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={[estilos.base, { color: COR[tipo], borderColor: COR[tipo] }]}
      {...(testID === undefined ? {} : { testID })}
    >
      {texto}
    </Text>
  );
}

const COR = { erro: cores.erro, sucesso: cores.sucesso, info: cores.aviso } as const;
const estilos = StyleSheet.create({
  base: { borderWidth: 1, borderRadius: 8, padding: espaco.m, fontSize: 14 },
});
