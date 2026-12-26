import { StyleSheet, Text, View } from "react-native";
import { cores } from "./theme";

/** Texto corrido. `fraco` para instruções e avisos. */
export function Texto(p: { children: string; fraco?: boolean; testID?: string }) {
  return (
    <Text
      style={[estilos.texto, p.fraco && estilos.fraco]}
      {...(p.testID === undefined ? {} : { testID: p.testID })}
    >
      {p.children}
    </Text>
  );
}

/** Linha "rótulo: valor". */
export function Dado({ rotulo, valor, testID }: { rotulo: string; valor: string; testID?: string }) {
  return (
    <View>
      <Text style={estilos.fraco}>{rotulo}</Text>
      <Text selectable style={estilos.texto} {...(testID === undefined ? {} : { testID })}>
        {valor}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  texto: { color: cores.texto, fontSize: 16 },
  fraco: { color: cores.textoFraco, fontSize: 14 },
});
