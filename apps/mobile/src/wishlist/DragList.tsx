import { type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Dimensions, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { t } from "@/i18n/pt-BR";
import { cores, espaco } from "@/ui/theme";
import type { ScrollControl } from "@/ui/useScrollControl";
import { dropIndex, type Medida } from "./reorder";

/** Distância da borda da tela em que o arraste rola a lista, e quanto rola por quadro. */
const BORDA = 140;
const PASSO = 10;

interface Linha {
  readonly id: number;
  readonly nome: string;
  readonly conteudo: ReactNode;
}
interface Props {
  readonly linhas: readonly Linha[];
  readonly rolagem: ScrollControl;
  /** A linha da posição `de` foi solta na posição `para`. */
  readonly aoSoltar: (de: number, para: number) => void;
  /** Movimento de uma posição, pelo leitor de tela. */
  readonly aoMover: (de: number, para: number) => void;
}

/** Lista que se reordena segurando a alça de cada linha. Perto das bordas da tela, ela rola sozinha. */
export function DragList({ linhas, rolagem, aoSoltar, aoMover }: Props) {
  const medidas = useRef(new Map<number, Medida>());
  const [arraste, setArraste] = useState<{ id: number; de: number; para: number } | null>(null);
  const [deslocamento] = useState(() => new Animated.Value(0));
  // Do gesto em andamento: quanto o dedo andou, quanto a lista rolou e onde o dedo está na tela.
  const gesto = useRef({ dedo: 0, rolado: 0, y: 0 });
  const quadro = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  useEffect(() => () => clearInterval(quadro.current), []);

  const emOrdem = () => linhas.map((l) => medidas.current.get(l.id) ?? { y: 0, height: 0 });
  const destino = (de: number) => dropIndex(emOrdem(), de, gesto.current.dedo + gesto.current.rolado);
  const acompanhar = (id: number, de: number) => {
    deslocamento.setValue(gesto.current.dedo + gesto.current.rolado);
    const para = destino(de);
    setArraste((a) => (a?.id === id && a.para === para ? a : { id, de, para }));
  };

  const pan = (id: number, de: number) =>
    Gesture.Pan()
      .withTestId(`arrastar-${id}`)
      .runOnJS(true)
      // Só a alça arrasta: não precisa esperar para decidir entre arrastar e rolar.
      .minDistance(1)
      .onStart((e) => {
        gesto.current = { dedo: e.translationY, rolado: 0, y: e.absoluteY };
        acompanhar(id, de);
        clearInterval(quadro.current);
        quadro.current = setInterval(() => {
          const { y } = gesto.current;
          const { height } = Dimensions.get("window");
          // Na horizontal sobra pouca altura: a borda encolhe junto.
          const borda = Math.min(BORDA, height * 0.2);
          const passo = y < borda ? -PASSO : y > height - borda ? PASSO : 0;
          const rolou = passo === 0 ? 0 : rolagem.rolar(passo);
          if (rolou === 0) return;
          gesto.current.rolado += rolou;
          acompanhar(id, de);
        }, 16);
      })
      .onUpdate((e) => {
        gesto.current.dedo = e.translationY;
        gesto.current.y = e.absoluteY;
        acompanhar(id, de);
      })
      .onEnd((_, concluido) => {
        // O Android pode cancelar o toque no meio (uma ligação, por exemplo): nada muda.
        if (!concluido) return;
        const para = destino(de);
        if (para !== de) aoSoltar(de, para);
      })
      .onFinalize(() => {
        clearInterval(quadro.current);
        // Depois da ordem nova chegar à tela: antes, a linha piscaria no lugar antigo.
        setTimeout(() => {
          setArraste(null);
          deslocamento.setValue(0);
        }, 0);
      });

  /** Quanto a linha `i` abre de espaço para a que está sendo arrastada. */
  const abertura = (i: number): number => {
    if (!arraste || i === arraste.de) return 0;
    const altura = (medidas.current.get(arraste.id)?.height ?? 0) + espaco.m;
    if (i > arraste.de && i <= arraste.para) return -altura;
    if (i < arraste.de && i >= arraste.para) return altura;
    return 0;
  };

  return (
    <View accessibilityRole="list" style={estilos.lista}>
      {linhas.map((l, i) => {
        const pega = arraste?.id === l.id;
        const acoes = [
          ...(i > 0 ? [{ name: "cima", label: t.desejos.moverCima }] : []),
          ...(i < linhas.length - 1 ? [{ name: "baixo", label: t.desejos.moverBaixo }] : []),
        ];
        return (
          <Animated.View
            key={l.id}
            role="listitem"
            onLayout={(e) => medidas.current.set(l.id, e.nativeEvent.layout)}
            style={[
              estilos.linha,
              pega && estilos.pega,
              { transform: [{ translateY: pega ? deslocamento : abertura(i) }] },
            ]}
          >
            <GestureDetector gesture={pan(l.id, i)}>
              <View
                accessible
                accessibilityLabel={t.desejos.arrastar(l.nome)}
                accessibilityActions={acoes}
                onAccessibilityAction={(e) => aoMover(i, e.nativeEvent.actionName === "cima" ? i - 1 : i + 1)}
                style={estilos.alca}
              >
                <Text style={estilos.risco}>≡</Text>
              </View>
            </GestureDetector>
            <View style={estilos.conteudo}>{l.conteudo}</View>
          </Animated.View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: { gap: espaco.m },
  linha: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
    backgroundColor: cores.fundo,
  },
  pega: { zIndex: 1, elevation: 8, borderColor: cores.link },
  alca: { width: 48, alignItems: "center", justifyContent: "center" },
  risco: { color: cores.textoFraco, fontSize: 28 },
  conteudo: { flex: 1, gap: 4, paddingVertical: espaco.m, paddingRight: espaco.m },
});
