import { formatBRL, type GamesPage, PLAN_NAME, type PlanInfo } from "@gamebug/shared";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { Button } from "@/ui/Button";
import { GameCover } from "@/ui/GameCover";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";

interface Props {
  readonly plano: PlanInfo;
  /** É o plano da assinatura atual. */
  readonly atual: boolean;
  readonly podeAssinar: boolean;
  readonly aoEscolher: (teste: boolean) => void;
}

/** Um plano do comparativo: preço, jogos inclusos, capas de exemplo e os botões de assinar. */
export function PlanCard({ plano, atual, podeAssinar, aoEscolher }: Props) {
  const { api } = useAuth();
  const { id } = plano;
  const { data: capas } = useQuery({
    queryKey: ["capas-do-plano", id],
    queryFn: () => api.get<GamesPage>(`/games?plano=${id}&tamanho=4`),
    staleTime: Infinity,
  });
  const nome = PLAN_NAME[id];
  return (
    <View testID={`plano-${id}`} style={estilos.quadro}>
      <Text accessibilityRole="header" style={estilos.titulo}>
        {nome}
      </Text>
      {atual && (
        <Text testID={`plano-${id}-selo`} style={estilos.selo}>
          {t.assinatura.seuPlano}
        </Text>
      )}
      <Text testID={`plano-${id}-preco`} style={estilos.preco}>
        {t.assinatura.preco(formatBRL(plano.preco))}
      </Text>
      <Texto>{t.assinatura.jogos(plano.jogos_inclusos)}</Texto>
      {capas && (
        <View style={estilos.capas}>
          {capas.itens.map((j) => (
            <GameCover key={j.id} slug={j.slug} nome={j.nome} style={estilos.capa} />
          ))}
        </View>
      )}
      <Button
        tipo="link"
        rotulo={t.assinatura.verJogos}
        nomeAcessivel={`${t.assinatura.verJogos} ${nome}`}
        testID={`plano-${id}-jogos`}
        onPress={() => router.dismissTo({ pathname: "/jogos", params: { plano: id } })}
      />
      {podeAssinar && (
        <Button
          rotulo={t.assinatura.assinar}
          nomeAcessivel={`${t.assinatura.assinar} ${nome}`}
          testID={`plano-${id}-assinar`}
          onPress={() => aoEscolher(false)}
        />
      )}
      {podeAssinar && plano.teste_gratis_disponivel === true && (
        <Button
          tipo="link"
          rotulo={t.assinatura.teste(plano.teste_gratis_dias)}
          nomeAcessivel={`${t.assinatura.teste(plano.teste_gratis_dias)}, ${nome}`}
          testID={`plano-${id}-teste`}
          onPress={() => aoEscolher(true)}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  quadro: {
    gap: espaco.p,
    padding: espaco.m,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
  },
  titulo: { color: cores.titulo, fontSize: 20, fontWeight: "700" },
  selo: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: cores.destaque,
    color: cores.titulo,
    fontSize: 12,
  },
  preco: { color: cores.titulo, fontSize: 20, fontWeight: "700" },
  capas: { flexDirection: "row", gap: espaco.p },
  capa: { width: 64 },
});
