import type { CartItem, PatchCartItem } from "@gamebug/shared";
import { router } from "expo-router";
import { useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import Swipeable, { type SwipeableMethods } from "react-native-gesture-handler/ReanimatedSwipeable";
import { t } from "@/i18n/pt-BR";
import { Button } from "@/ui/Button";
import { Price } from "@/ui/Price";
import { cores, espaco } from "@/ui/theme";
import { RentalEditor } from "./RentalEditor";
import { RentalInfo } from "./RentalInfo";

/** Qual jogo sai quando a linha de `jogoId` é deslizada. */
export function swipeTarget(itens: readonly CartItem[], jogoId: number, trocado: boolean): number {
  if (!trocado) return jogoId;
  const i = itens.findIndex((x) => x.jogo_id === jogoId);
  return (itens[i + 1] ?? itens[i - 1])?.jogo_id ?? jogoId;
}

interface Props {
  readonly item: CartItem;
  /** O dia de Brasília do relógio da sessão. */
  readonly hoje: string;
  readonly alterar: (jogoId: number, corpo: PatchCartItem) => Promise<unknown>;
  readonly podeDeslizar: boolean;
  readonly aoRemover: () => void;
  /** Termina quando a remoção acabou, com ou sem sucesso. */
  readonly aoDeslizar: () => Promise<void>;
}

/** Um item do carrinho. Sai pelo botão ou deslizando para a esquerda. */
export function CartRow({ item, hoje, alterar, podeDeslizar, aoRemover, aoDeslizar }: Props) {
  const linha = useRef<SwipeableMethods>(null);
  return (
    <Swipeable
      ref={linha}
      testID={`carrinho-item-${item.slug}`}
      enabled={podeDeslizar}
      friction={1.5}
      rightThreshold={80}
      overshootRight={false}
      renderRightActions={() => (
        <View importantForAccessibility="no-hide-descendants" style={estilos.fundo}>
          <Text style={estilos.textoFundo}>{t.carrinho.remover}</Text>
        </View>
      )}
      // Se a linha continua na lista, ela volta ao lugar.
      onSwipeableOpen={() => void aoDeslizar().then(() => linha.current?.close?.())}
    >
      <View style={estilos.linha}>
        <Text
          accessibilityRole="link"
          accessibilityActions={[{ name: "remover", label: t.carrinho.remover }]}
          onAccessibilityAction={aoRemover}
          style={estilos.nome}
          onPress={() => router.navigate(`/jogo/${item.slug}`)}
        >
          {item.nome}
        </Text>
        <Price preco={item.preco} promocional={item.preco_promocional} emPromocao={item.em_promocao} />
        <RentalInfo item={item} renovacao={item.renovacao_de !== null} />
        <RentalEditor item={item} hoje={hoje} alterar={alterar} />
        <Button
          tipo="link"
          rotulo={t.carrinho.remover}
          nomeAcessivel={t.carrinho.removerItem(item.nome)}
          testID={`carrinho-remover-${item.slug}`}
          onPress={aoRemover}
        />
      </View>
    </Swipeable>
  );
}

const estilos = StyleSheet.create({
  linha: {
    gap: 4,
    padding: espaco.m,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
    backgroundColor: cores.fundo,
  },
  nome: { color: cores.titulo, fontSize: 16, fontWeight: "600", minHeight: 24 },
  fundo: {
    width: 120,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#b91c1c",
    borderRadius: 8,
  },
  textoFundo: { color: cores.titulo, fontSize: 16, fontWeight: "600" },
});
