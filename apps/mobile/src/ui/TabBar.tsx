import { Pressable, StyleSheet, Text, View } from "react-native";
import { cores } from "./theme";

interface Props<T extends string> {
  readonly rotulo: string;
  readonly valor: T;
  readonly abas: readonly { readonly valor: T; readonly rotulo: string }[];
  readonly onChange: (valor: T) => void;
}

/** Abas dentro de uma tela. */
export function TabBar<T extends string>({ rotulo, valor, abas, onChange }: Props<T>) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={rotulo} style={estilos.barra}>
      {abas.map((a) => {
        const atual = a.valor === valor;
        return (
          <Pressable
            key={a.valor}
            accessibilityRole="tab"
            accessibilityLabel={a.rotulo}
            accessibilityState={{ selected: atual }}
            onPress={() => onChange(a.valor)}
            style={[estilos.aba, atual && estilos.atual]}
          >
            <Text style={[estilos.texto, atual && estilos.textoAtual]}>{a.rotulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  barra: { flexDirection: "row", borderBottomWidth: 1, borderColor: cores.borda },
  aba: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 2,
    borderColor: "transparent",
  },
  atual: { borderColor: cores.link },
  texto: { color: cores.textoFraco, fontSize: 14 },
  textoAtual: { color: cores.titulo, fontWeight: "600" },
});
