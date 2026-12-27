import type { Ref } from "react";
import { StyleSheet, Text, TextInput, type TextInputProps, View, type TextInputInstance } from "react-native";
import { cores } from "./theme";

interface Props extends Omit<TextInputProps, "testID" | "accessibilityLabel" | "style"> {
  readonly rotulo: string;
  readonly erro?: string | undefined;
  readonly testID?: string;
  readonly ref?: Ref<TextInputInstance>;
}

/** Campo com rótulo visível, o mesmo nome acessível e a mensagem de erro embaixo. */
export function Field({ rotulo, erro, testID, ...input }: Props) {
  return (
    <View style={estilos.campo}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <TextInput
        accessibilityLabel={rotulo}
        autoCapitalize="none"
        autoCorrect={false}
        placeholderTextColor={cores.textoFraco}
        style={[estilos.entrada, erro !== undefined && estilos.comErro]}
        {...input}
        {...(testID === undefined ? {} : { testID })}
      />
      {erro !== undefined && (
        <Text
          accessibilityLiveRegion="polite"
          style={estilos.erro}
          {...(testID === undefined ? {} : { testID: `${testID}-erro` })}
        >
          {erro}
        </Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: { gap: 4 },
  rotulo: { color: cores.texto, fontSize: 14, fontWeight: "500" },
  entrada: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
    paddingHorizontal: 12,
    color: cores.texto,
    backgroundColor: cores.painel,
    fontSize: 16,
  },
  comErro: { borderColor: cores.erro },
  erro: { color: cores.erro, fontSize: 14 },
});
