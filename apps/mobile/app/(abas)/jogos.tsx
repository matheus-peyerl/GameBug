import { GAME_ORDERS, type GameSummary, PLANS } from "@gamebug/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { errorMessage } from "@/api/errors";
import { type Filtros, FILTROS_PADRAO } from "@/catalog/api";
import { FiltersSheet } from "@/catalog/FiltersSheet";
import { GameRow } from "@/catalog/GameRow";
import { useGames } from "@/catalog/useGames";
import { t } from "@/i18n/pt-BR";
import { useDebounced } from "@/lib/useDebounced";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { Notice } from "@/ui/Notice";
import { Select } from "@/ui/Select";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";

const ORDENS = GAME_ORDERS.map((valor) => ({ valor, rotulo: t.jogos.ordens[valor] }));
const ESPERA_BUSCA_MS = 300;

export default function Jogos() {
  const [busca, setBusca] = useState("");
  const [escolhas, setEscolhas] = useState<Omit<Filtros, "busca">>(FILTROS_PADRAO);
  const [painel, setPainel] = useState(false);
  const [buscaParada, pararBusca] = useDebounced(busca, ESPERA_BUSCA_MS);
  const filtros = useMemo<Filtros>(() => ({ ...escolhas, busca: buscaParada }), [escolhas, buscaParada]);
  const lista = useGames(filtros);

  // "Ver os jogos do plano" chega por parâmetro; depois de usado ele sai, para valer de novo na próxima vez.
  const { plano } = useLocalSearchParams<{ plano?: string }>();
  useEffect(() => {
    if (plano === undefined) return;
    setBusca("");
    pararBusca("");
    setEscolhas({ ...FILTROS_PADRAO, plano: PLANS.find((p) => p === plano) ?? null });
    router.setParams({ plano: undefined });
  }, [plano, pararBusca]);

  const limpar = () => {
    setBusca("");
    // Sem esperar: a lista seria pedida antes com a busca antiga.
    pararBusca("");
    setEscolhas(FILTROS_PADRAO);
  };

  return (
    <SafeAreaView style={estilos.tela} edges={["top", "left", "right"]}>
      <FlatList<GameSummary>
        data={lista.jogos}
        renderItem={({ item }) => <GameRow jogo={item} />}
        // O índice entra na chave porque a lista pode, de propósito, ter o mesmo jogo duas vezes.
        keyExtractor={(j, i) => `${j.id}-${i}`}
        contentContainerStyle={estilos.conteudo}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={12}
        onEndReached={lista.carregarMais}
        onEndReachedThreshold={0.3}
        refreshControl={<RefreshControl refreshing={lista.atualizando} onRefresh={lista.recarregar} />}
        ListHeaderComponent={
          <View style={estilos.topo}>
            <Text accessibilityRole="header" style={estilos.titulo}>
              {t.jogos.titulo}
            </Text>
            <Field
              rotulo={t.jogos.busca}
              placeholder={t.jogos.buscaPlaceholder}
              value={busca}
              onChangeText={setBusca}
              maxLength={80}
              returnKeyType="search"
            />
            <Select
              rotulo={t.jogos.ordem}
              valor={escolhas.ordem}
              opcoes={ORDENS}
              onChange={(ordem) => setEscolhas((e) => ({ ...e, ordem }))}
            />
            <Button rotulo={t.jogos.filtros} onPress={() => setPainel(true)} />
            {lista.erroAtualizar !== null && <Notice tipo="erro" texto={errorMessage(lista.erroAtualizar)} />}
            {lista.total !== undefined && (
              <Text accessibilityLiveRegion="polite" style={estilos.total}>
                {t.jogos.contador(lista.total)}
              </Text>
            )}
          </View>
        }
        ListFooterComponent={
          <View style={estilos.rodape}>
            {(lista.carregando || lista.carregandoMais) && <Texto fraco>{t.jogos.carregando}</Texto>}
            {lista.falhou && !lista.carregandoMais && (
              <>
                <Notice tipo="erro" texto={t.jogos.erro} />
                <Button rotulo={t.jogos.tentarNovamente} onPress={lista.tentarDeNovo} />
              </>
            )}
            {lista.total === 0 && (
              <>
                <Texto>{t.jogos.nenhum}</Texto>
                <Button rotulo={t.jogos.limpar} onPress={limpar} />
              </>
            )}
            {lista.fim && lista.total !== 0 && <Texto fraco>{t.jogos.fim}</Texto>}
          </View>
        }
      />
      {painel && (
        <FiltersSheet
          filtros={escolhas}
          aoFechar={() => setPainel(false)}
          aoAplicar={(e) => {
            setEscolhas((atual) => ({ ...atual, ...e }));
            setPainel(false);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { padding: espaco.m },
  topo: { gap: espaco.m, marginBottom: espaco.m },
  titulo: { color: cores.titulo, fontSize: 24, fontWeight: "700" },
  total: { color: cores.textoFraco, fontSize: 14 },
  rodape: { gap: espaco.m, paddingVertical: espaco.m },
});
