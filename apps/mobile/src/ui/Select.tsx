import { Picker } from "@react-native-picker/picker";
import { StyleSheet, Text, View } from "react-native";
import { cores } from "./theme";

interface Props<T extends string | number> {
  readonly rotulo: string;
  readonly valor: T;
  readonly opcoes: readonly { readonly valor: T; readonly rotulo: string }[];
  readonly onChange: (valor: T) => void;
  readonly erro?: string | undefined;
  readonly desativado?: boolean;
  readonly testID?: string;
}

/** O componente nativo aceita o nome acessível da opção, mas os tipos da biblioteca não o declaram. */
const descricao = (contentDescription: string): object => ({ contentDescription });

/** Seletor nativo do Android. O nome acessível de cada opção leva o rótulo, que o componente nativo não aceita. */
export function Select<T extends string | number>(p: Props<T>) {
  const { rotulo, valor, opcoes, onChange, erro, desativado = false, testID } = p;
  return (
    <View style={estilos.campo}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <View style={[estilos.moldura, erro !== undefined && estilos.comErro]}>
        <Picker
          enabled={!desativado}
          selectedValue={valor}
          onValueChange={(v) => onChange(v)}
          prompt={rotulo}
          dropdownIconColor={cores.texto}
          style={estilos.seletor}
          {...(testID === undefined ? {} : { testID })}
        >
          {opcoes.map((o) => (
            <Picker.Item
              key={o.valor}
              value={o.valor}
              label={o.rotulo}
              {...descricao(`${rotulo}: ${o.rotulo}`)}
              style={estilos.opcao}
            />
          ))}
        </Picker>
      </View>
      {erro !== undefined && (
        <Text accessibilityLiveRegion="polite" style={estilos.erro}>
          {erro}
        </Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: { gap: 4 },
  rotulo: { color: cores.texto, fontSize: 14, fontWeight: "500" },
  moldura: {
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
    backgroundColor: cores.painel,
    overflow: "hidden",
  },
  seletor: { color: cores.texto, height: 52 },
  opcao: { color: cores.texto, backgroundColor: cores.painel, fontSize: 16 },
  comErro: { borderColor: cores.erro },
  erro: { color: cores.erro, fontSize: 14 },
});
