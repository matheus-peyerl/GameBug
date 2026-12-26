import { formatBRL, formatNota, type GameSummary } from "@gamebug/shared";
import { router } from "expo-router";
import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { t } from "@/i18n/pt-BR";
import { GameCover } from "@/ui/GameCover";
import { Price } from "@/ui/Price";
import { Stars } from "@/ui/Stars";
import { cores, espaco } from "@/ui/theme";

/** Um jogo da lista: leva ao detalhe. O nome acessível junta o que a linha mostra. */
export const GameRow = memo(function GameRow({ jogo }: { jogo: GameSummary }) {
  const promocao = jogo.em_promocao && jogo.preco_promocional !== null;
  const nota = jogo.nota === null ? t.catalogo.semAvaliacoes : t.catalogo.notaDe(formatNota(jogo.nota));
  const preco = promocao
    ? `${t.catalogo.emPromocao}: ${formatBRL(jogo.preco_promocional ?? 0)}`
    : formatBRL(jogo.preco);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${jogo.nome}, ${nota}, ${preco}`}
      onPress={() => router.navigate(`/jogo/${jogo.slug}`)}
      style={estilos.linha}
    >
      <View importantForAccessibility="no-hide-descendants">
        <GameCover slug={jogo.slug} nome={jogo.nome} style={estilos.capa} />
      </View>
      <View style={estilos.dados}>
        <Text style={estilos.nome}>{jogo.nome}</Text>
        <Stars nota={jogo.nota} />
        <Price preco={jogo.preco} promocional={jogo.preco_promocional} emPromocao={jogo.em_promocao} />
      </View>
    </Pressable>
  );
});

const estilos = StyleSheet.create({
  linha: {
    flexDirection: "row",
    gap: espaco.m,
    padding: espaco.p,
    marginBottom: espaco.p,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
  },
  capa: { width: 72 },
  dados: { flex: 1, justifyContent: "center", gap: 4 },
  nome: { color: cores.titulo, fontSize: 16, fontWeight: "600" },
});
