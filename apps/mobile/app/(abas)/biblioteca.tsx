import { LIBRARY_ORDERS, type LibraryOrder } from "@gamebug/shared";
import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { invalidateAccess } from "@/commerce/invalidate";
import { t } from "@/i18n/pt-BR";
import { useRefocus } from "@/lib/useRefocus";
import { Alugados, Comprados, DoPlano } from "@/library/Lists";
import { Field } from "@/ui/Field";
import { Screen } from "@/ui/Screen";
import { Select } from "@/ui/Select";
import { TabBar } from "@/ui/TabBar";

const ORDENS = LIBRARY_ORDERS.map((valor) => ({ valor, rotulo: t.biblioteca.ordens[valor] }));
const LISTAS = { comprados: Comprados, alugados: Alugados, plano: DoPlano } as const;
type Aba = keyof typeof LISTAS;
const ABAS = (["comprados", "alugados", "plano"] as const).map((valor) => ({
  valor,
  rotulo: t.biblioteca[valor],
}));

/** Os jogos comprados, alugados e do plano. O acesso muda com o relógio: relê a cada visita e ao puxar. */
export default function Biblioteca() {
  const client = useQueryClient();
  const [aba, setAba] = useState<Aba>("comprados");
  // Uma notificação pode pedir a aba (`?aba=alugados`); atendido, o pedido sai para poder se repetir.
  const pedida = useLocalSearchParams<{ aba?: string }>().aba;
  useEffect(() => {
    if (pedida === undefined) return;
    if (Object.keys(LISTAS).includes(pedida)) setAba(pedida as Aba);
    router.setParams({ aba: undefined });
  }, [pedida]);
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<LibraryOrder>("nome");
  const reler = () => invalidateAccess(client);
  useRefocus(reler);
  const Lista = LISTAS[aba];
  return (
    <Screen titulo={t.biblioteca.titulo} aoAtualizar={reler}>
      <Field rotulo={t.biblioteca.buscar} value={busca} onChangeText={setBusca} returnKeyType="search" />
      <Select rotulo={t.biblioteca.ordenarPor} valor={ordem} opcoes={ORDENS} onChange={setOrdem} />
      <TabBar rotulo={t.biblioteca.abas} valor={aba} abas={ABAS} onChange={setAba} />
      <Lista busca={busca} ordem={ordem} />
    </Screen>
  );
}
