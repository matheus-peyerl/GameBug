import type { WishlistItem } from "@gamebug/shared";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { t } from "@/i18n/pt-BR";
import { formatDay } from "@/lib/dates";
import { Button } from "@/ui/Button";
import { GameCover } from "@/ui/GameCover";
import { Price } from "@/ui/Price";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";

interface Props {
  readonly item: WishlistItem;
  /** null: o carrinho ainda não chegou. */
  readonly noCarrinho: boolean | null;
  readonly ocupado: boolean;
  readonly aoComprar: () => void;
  readonly aoRemover: () => void;
}

/** O conteúdo de uma linha da lista de desejos. */
export function WishlistRow({ item, noCarrinho, ocupado, aoComprar, aoRemover }: Props) {
  const { nome, slug } = item;
  return (
    <>
      <View style={estilos.topo}>
        <View importantForAccessibility="no-hide-descendants">
          <GameCover slug={slug} nome={nome} style={estilos.capa} />
        </View>
        <View style={estilos.dados}>
          <Texto fraco>{String(item.posicao)}</Texto>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={nome}
            onPress={() => router.push(`/jogo/${encodeURIComponent(slug)}`)}
            style={estilos.link}
          >
            <Text style={estilos.nome}>{nome}</Text>
          </Pressable>
          <Price
            preco={item.preco_original ?? item.preco}
            promocional={item.preco}
            emPromocao={item.em_promocao && item.preco_original !== null}
          />
          {item.em_promocao && <Texto>{t.catalogo.emPromocao}</Texto>}
          <Texto fraco>{t.desejos.adicionadoEm(formatDay(item.adicionado_em))}</Texto>
        </View>
      </View>
      <Button
        tipo="link"
        rotulo={noCarrinho ? t.detalhe.noCarrinho : t.desejos.carrinho}
        nomeAcessivel={noCarrinho ? t.desejos.jogoNoCarrinho(nome) : t.desejos.jogoAoCarrinho(nome)}
        ocupado={ocupado}
        desativado={noCarrinho !== false}
        onPress={aoComprar}
      />
      <Button
        tipo="link"
        rotulo={t.desejos.remover}
        nomeAcessivel={t.desejos.removerJogo(nome)}
        ocupado={ocupado}
        onPress={aoRemover}
      />
    </>
  );
}

const estilos = StyleSheet.create({
  topo: { flexDirection: "row", gap: espaco.m },
  capa: { width: 64 },
  dados: { flex: 1, gap: 4 },
  link: { minHeight: 48, justifyContent: "center" },
  nome: { color: cores.titulo, fontSize: 16, fontWeight: "600" },
});
