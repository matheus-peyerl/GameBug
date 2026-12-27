import { useMemo, useRef } from "react";
import type {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollViewInstance,
} from "react-native";

/** Deixa uma lista dentro de `Screen` rolar a tela (arrastar até a borda, por exemplo). */
export function useScrollControl() {
  const ref = useRef<ScrollViewInstance>(null);
  const medidas = useRef({ posicao: 0, altura: 0, conteudo: 0 });
  return useMemo(
    () => ({
      /** Rola `dy` pontos, sem passar do começo nem do fim, e devolve quanto rolou. */
      rolar(dy: number): number {
        const m = medidas.current;
        const nova = Math.max(0, Math.min(m.conteudo - m.altura, m.posicao + dy));
        const rolou = nova - m.posicao;
        if (rolou !== 0) {
          m.posicao = nova;
          ref.current?.scrollTo({ y: nova, animated: false });
        }
        return rolou;
      },
      props: {
        ref,
        scrollEventThrottle: 16,
        onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
          medidas.current.posicao = e.nativeEvent.contentOffset.y;
        },
        onLayout: (e: LayoutChangeEvent) => {
          medidas.current.altura = e.nativeEvent.layout.height;
        },
        onContentSizeChange: (_: number, altura: number) => {
          medidas.current.conteudo = altura;
        },
      },
    }),
    [],
  );
}
export type ScrollControl = ReturnType<typeof useScrollControl>;
