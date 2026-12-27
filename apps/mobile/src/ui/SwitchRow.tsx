import { StyleSheet, Switch, Text, View } from "react-native";
import { cores, espaco } from "./theme";

interface Props {
  readonly rotulo: string;
  readonly ligado: boolean;
  readonly onChange: (ligado: boolean) => void;
  readonly desativado?: boolean;
  readonly testID?: string;
}

/** Interruptor nativo com o rótulo ao lado. */
export function SwitchRow({ rotulo, ligado, onChange, desativado = false, testID }: Props) {
  return (
    <View style={estilos.linha}>
      <Text importantForAccessibility="no" style={estilos.rotulo}>
        {rotulo}
      </Text>
      <Switch
        accessibilityLabel={rotulo}
        value={ligado}
        disabled={desativado}
        onValueChange={onChange}
        trackColor={{ false: cores.borda, true: cores.destaque }}
        thumbColor={cores.titulo}
        {...(testID === undefined ? {} : { testID })}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { flexDirection: "row", alignItems: "center", gap: espaco.m, minHeight: 48 },
  rotulo: { flex: 1, color: cores.texto, fontSize: 16 },
});
