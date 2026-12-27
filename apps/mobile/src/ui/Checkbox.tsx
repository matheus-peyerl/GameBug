import { Pressable, StyleSheet, Text } from "react-native";
import { cores, espaco } from "./theme";

interface Props {
  readonly rotulo: string;
  readonly marcado: boolean;
  readonly onChange: (marcado: boolean) => void;
}

export function Checkbox({ rotulo, marcado, onChange }: Props) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={rotulo}
      accessibilityState={{ checked: marcado }}
      onPress={() => onChange(!marcado)}
      style={estilos.linha}
    >
      <Text style={[estilos.caixa, marcado && estilos.marcada]}>{marcado ? "✓" : ""}</Text>
      <Text style={estilos.rotulo}>{rotulo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: "row", alignItems: "center", gap: espaco.p, minHeight: 48 },
  caixa: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderRadius: 4,
    borderColor: cores.textoFraco,
    color: cores.titulo,
    textAlign: "center",
    lineHeight: 20,
  },
  marcada: { backgroundColor: cores.destaque, borderColor: cores.destaque },
  rotulo: { color: cores.texto, fontSize: 16 },
});
