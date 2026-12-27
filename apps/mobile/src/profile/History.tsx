import { formatBRL, type HistoryItem, type HistoryPage } from "@gamebug/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { formatDay } from "@/lib/dates";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Select } from "@/ui/Select";
import { Dado, Subtitulo, Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";
import { HISTORICO } from "./useProfile";

const h = t.historico;
type Ordem = keyof typeof h.ordens;
const ORDENS = (Object.keys(h.ordens) as Ordem[]).map((valor) => ({ valor, rotulo: h.ordens[valor] }));

/** Histórico da conta, 10 linhas por página, com ordem por data ou valor. */
export function History() {
  const { api } = useAuth();
  const [pagina, setPagina] = useState(1);
  const [ordem, setOrdem] = useState<Ordem>("data:desc");
  const [campo, direcao] = ordem.split(":");
  const { data, error, refetch } = useQuery({
    queryKey: [...HISTORICO, pagina, ordem],
    queryFn: () =>
      api.get<HistoryPage>(`/profile/history?pagina=${pagina}&ordem=${campo}&direcao=${direcao}`),
    placeholderData: keepPreviousData,
  });
  // O histórico encolheu (reset dos dados): volta para a última página que existe.
  const ultima = Math.max(1, data?.total_paginas ?? 1);
  const alem = data !== undefined && data.pagina === pagina && pagina > ultima;
  useEffect(() => {
    if (alem) setPagina(ultima);
  }, [alem, ultima]);

  return (
    <View style={estilos.area}>
      <Subtitulo>{h.legenda}</Subtitulo>
      <Select
        rotulo={h.ordenarPor}
        testID="historico-ordem"
        valor={ordem}
        opcoes={ORDENS}
        onChange={(v) => {
          setOrdem(v);
          setPagina(1);
        }}
      />
      {error !== null && (
        <>
          <Notice tipo="erro" texto={h.erro} />
          <Button rotulo={t.tentarDeNovo} onPress={() => void refetch()} />
        </>
      )}
      {!data && error === null && <Texto fraco>{h.carregando}</Texto>}
      {data?.total === 0 && <Texto>{h.vazio}</Texto>}
      {data !== undefined && data.itens.length > 0 && (
        <>
          {data.itens.map((i, n) => (
            <Linha key={n} item={i} />
          ))}
          <Texto testID="historico-pagina" fraco>
            {h.pagina(data.pagina, data.total_paginas)}
          </Texto>
          <View style={estilos.paginas}>
            <Button
              tipo="link"
              rotulo={h.anterior}
              testID="historico-anterior"
              desativado={data.pagina <= 1}
              onPress={() => setPagina(data.pagina - 1)}
            />
            <Button
              tipo="link"
              rotulo={h.proxima}
              testID="historico-proxima"
              desativado={data.pagina >= data.total_paginas}
              onPress={() => setPagina(data.pagina + 1)}
            />
          </View>
        </>
      )}
    </View>
  );
}

function Linha({ item: i }: { readonly item: HistoryItem }) {
  const status = i.status === null ? h.vazioCampo : (h.statusCodigos[i.status] ?? i.status);
  return (
    <View testID="historico-item" style={estilos.linha}>
      <Dado rotulo={h.data} valor={formatDay(i.data)} />
      <Dado rotulo={h.tipo} valor={h.tipos[i.tipo]} />
      <Dado rotulo={h.numero} valor={i.numero ?? h.vazioCampo} />
      <Dado rotulo={h.descricao} valor={i.descricao} />
      <Dado rotulo={h.valor} valor={i.valor === null ? h.vazioCampo : formatBRL(i.valor)} />
      <Dado rotulo={h.status} valor={status} />
    </View>
  );
}

const estilos = StyleSheet.create({
  area: { gap: espaco.m },
  linha: { gap: 4, padding: espaco.m, borderWidth: 1, borderColor: cores.borda, borderRadius: 8 },
  paginas: { flexDirection: "row", justifyContent: "space-between" },
});
