import { formatBRL, type OrderSummary } from "@gamebug/shared";
import { useQuery } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { formatDay } from "@/lib/dates";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";

export default function Pedidos() {
  const { api, status } = useAuth();
  const { data, error, refetch } = useQuery({
    queryKey: ["pedidos"],
    queryFn: () => api.get<OrderSummary[]>("/orders"),
    enabled: status === "logado",
  });
  if (status !== "logado") return <Redirect href="/login" />;
  return (
    <Screen titulo={t.pedidos.titulo}>
      <BackButton />
      {!data && error === null && <Texto fraco>{t.pedidos.carregando}</Texto>}
      {!data && error !== null && (
        <>
          <Notice tipo="erro" texto={t.pedidos.erro} />
          <Button rotulo={t.pedidos.tentarNovamente} onPress={() => void refetch()} />
        </>
      )}
      {data?.length === 0 && (
        <>
          <Texto testID="pedidos-vazio">{t.pedidos.vazio}</Texto>
          <Button rotulo={t.pedidos.verJogos} onPress={() => router.dismissTo("/jogos")} />
        </>
      )}
      {data !== undefined && data.length > 0 && (
        <View testID="pedidos-lista" style={estilos.lista}>
          {data.map((p) => (
            <Pressable
              key={p.id}
              accessibilityRole="link"
              testID={`pedido-${p.numero}`}
              onPress={() => router.navigate(`/pedido/${p.id}`)}
              style={estilos.pedido}
            >
              <Text style={estilos.numero}>{t.pedidos.numero(p.numero)}</Text>
              <Texto fraco>{`${formatDay(p.criado_em)} · ${t.pedidos.itens(p.quantidade)}`}</Texto>
              <Texto>{`${formatBRL(p.total)} · ${t.pedidos.status[p.status]}`}</Texto>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const estilos = StyleSheet.create({
  lista: { gap: espaco.p },
  pedido: { gap: 4, padding: espaco.m, borderWidth: 1, borderColor: cores.borda, borderRadius: 8 },
  numero: { color: cores.titulo, fontSize: 16, fontWeight: "600" },
});
