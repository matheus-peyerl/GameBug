import { brasiliaDay, type Charge, formatBRL, formatDayBr, PLAN_NAME } from "@gamebug/shared";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/AuthProvider";
import { COBRANCAS } from "@/commerce/invalidate";
import { t } from "@/i18n/pt-BR";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";

/** Histórico de cobranças, da mais nova para a mais antiga (como o servidor manda). */
export function Charges() {
  const { api } = useAuth();
  const { data, error, refetch } = useQuery({
    queryKey: COBRANCAS,
    queryFn: () => api.get<Charge[]>("/subscription/charges"),
  });
  return (
    <View testID="assinatura-historico" style={estilos.lista}>
      <Text accessibilityRole="header" style={estilos.titulo}>
        {t.assinatura.historico}
      </Text>
      {error !== null && (
        <>
          <Notice tipo="erro" texto={t.assinatura.erroHistorico} />
          <Button tipo="link" rotulo={t.assinatura.tentarNovamente} onPress={() => void refetch()} />
        </>
      )}
      {data === undefined && error === null && <Texto fraco>{t.assinatura.carregando}</Texto>}
      {data?.length === 0 && <Texto fraco>{t.assinatura.semCobrancas}</Texto>}
      {data?.map((c) => (
        <View key={c.id} testID={`cobranca-${c.numero}`} style={estilos.linha}>
          <Texto>{t.assinatura.descricao[c.tipo](PLAN_NAME[c.plano])}</Texto>
          <Texto fraco>{`${c.numero}, ${formatDayBr(brasiliaDay(new Date(c.data)))}`}</Texto>
          <Texto>{formatBRL(c.valor)}</Texto>
          <Texto fraco>{`${t.assinatura.cartao} ${t.assinatura.cartaoFinal(c.cartao_final)}`}</Texto>
          <Texto>
            {c.status === "aprovada" ? t.assinatura.aprovada : t.assinatura.recusada(c.motivo ?? "")}
          </Texto>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: { gap: espaco.p },
  titulo: { color: cores.titulo, fontSize: 20, fontWeight: "700" },
  linha: { gap: 4, paddingVertical: espaco.p, borderTopWidth: 1, borderColor: cores.borda },
});
