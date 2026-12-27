import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { SlowHint } from "./SlowHint";
import { cores } from "./theme";

interface Props {
  readonly rotulo: string;
  /** Quando o rótulo sozinho não basta para o leitor de tela. */
  readonly nomeAcessivel?: string;
  readonly onPress: () => void;
  readonly ocupado?: boolean;
  /** Ação indisponível agora (ex.: já feita). */
  readonly desativado?: boolean;
  /** Para o botão que abre e fecha um painel. */
  readonly aberto?: boolean;
  readonly testID?: string;
  /** `link` para as ações secundárias. */
  readonly tipo?: "cheio" | "link";
}

export function Button({
  rotulo,
  nomeAcessivel = rotulo,
  onPress,
  ocupado = false,
  desativado = false,
  aberto,
  testID,
  tipo = "cheio",
}: Props) {
  const parado = ocupado || desativado;
  // Vários botões podem ficar ocupados pela mesma ação: só o tocado diz que está demorando.
  const toque = useRef(0);
  const [meu, setMeu] = useState(false);
  useEffect(() => setMeu(ocupado && Date.now() - toque.current < 1000), [ocupado]);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={nomeAcessivel}
        accessibilityState={{ disabled: parado, ...(aberto === undefined ? {} : { expanded: aberto }) }}
        disabled={parado}
        onPress={() => {
          toque.current = Date.now();
          onPress();
        }}
        style={[tipo === "cheio" ? estilos.cheio : estilos.link, parado && estilos.parado]}
        {...(testID === undefined ? {} : { testID })}
      >
        <Text style={tipo === "cheio" ? estilos.textoCheio : estilos.textoLink}>{rotulo}</Text>
      </Pressable>
      <SlowHint ativo={ocupado && meu} />
    </>
  );
}

// 48 de altura: o alvo mínimo de toque recomendado no Android.
const estilos = StyleSheet.create({
  cheio: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: cores.destaque,
  },
  link: { minHeight: 48, justifyContent: "center" },
  parado: { opacity: 0.6 },
  textoCheio: { color: cores.titulo, fontSize: 16, fontWeight: "600" },
  textoLink: { color: cores.link, fontSize: 16 },
});
