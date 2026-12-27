import { Pressable, StyleSheet, Text, View } from "react-native";
import { cores, espaco } from "./theme";

interface Props<T extends string | number> {
  readonly rotulo: string;
  readonly valor: T | null;
  readonly opcoes: readonly { readonly valor: T; readonly rotulo: string; readonly testID?: string }[];
  readonly onChange: (valor: T) => void;
  readonly erro?: string | undefined;
}

export function RadioGroup<T extends string | number>(p: Props<T>) {
  const { rotulo, valor, opcoes, onChange, erro } = p;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={rotulo}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      {opcoes.map((o) => (
        <Pressable
          key={o.valor}
          accessibilityRole="radio"
          accessibilityLabel={o.rotulo}
          accessibilityState={{ checked: valor === o.valor }}
          onPress={() => onChange(o.valor)}
          style={estilos.opcao}
          {...(o.testID === undefined ? {} : { testID: o.testID })}
        >
          <View style={[estilos.circulo, valor === o.valor && estilos.marcado]} />
          <Text style={estilos.texto}>{o.rotulo}</Text>
        </Pressable>
      ))}
      {erro !== undefined && (
        <Text accessibilityLiveRegion="polite" style={estilos.erro}>
          {erro}
        </Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  rotulo: { color: cores.texto, fontSize: 14, fontWeight: "500" },
  opcao: { flexDirection: "row", alignItems: "center", gap: espaco.p, minHeight: 48 },
  circulo: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: cores.textoFraco },
  marcado: { borderWidth: 6, borderColor: cores.destaque, backgroundColor: cores.titulo },
  texto: { color: cores.texto, fontSize: 16 },
  erro: { color: cores.erro, fontSize: 14 },
});
