import {
  formatBRL,
  formatDayBr,
  pendingLastDay,
  periodDays,
  PLAN_NAME,
  PLAN_PRICE,
  prorate,
  remainingDays,
  type Subscription,
} from "@gamebug/shared";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { errorMessage } from "@/api/errors";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { VARIANTES } from "@/presentation/ids";
import { useVariant } from "@/presentation/useVariant";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Dado, Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";
import { CancelDialog } from "./CancelDialog";
import { CardForm } from "./CardForm";
import { useSubscriptionActions } from "./useSubscriptionActions";

/** Quanto custa passar ao Premium agora, em reais. */
function valorProporcional({ hoje, periodo_inicio, proxima_cobranca }: Subscription): number {
  if (!proxima_cobranca) return 0;
  const { data } = proxima_cobranca;
  const diferenca = PLAN_PRICE.premium - PLAN_PRICE.basico;
  return prorate(diferenca, remainingDays(hoje, data), periodDays(periodo_inicio, data)) / 100;
}

/**
 * "Minha assinatura" e as ações de cada status. Use com `key` no status e no plano: quando um deles muda,
 * o que estava aberto (confirmação, diálogo, erro) já não vale.
 */
export function MySubscription({ assinatura: a }: { assinatura: Subscription }) {
  const { mudarPlano, cancelar, reativar, trocarCartao, pagarAgora } = useSubscriptionActions();
  const [aberto, setAberto] = useState<"upgrade" | "cancelar" | "cartao" | null>(null);
  const acao = useAction(async (fazer: () => Promise<void>) => {
    await fazer();
    setAberto(null);
  });
  const voltarConfirma = useVariant(VARIANTES.dialogo);

  const { status, plano, proxima_cobranca: proxima, downgrade_para: downgrade } = a;
  const podeMudar = status === "teste" || status === "ativa";
  const abrir = (qual: typeof aberto) => {
    acao.limpar();
    setAberto(qual);
  };
  const fechar = () => abrir(null);
  const confirmarCancelamento = () => void acao.executar(cancelar);

  return (
    <View testID="minha-assinatura" style={estilos.quadro}>
      <Text accessibilityRole="header" style={estilos.titulo}>
        {t.assinatura.minha}
      </Text>
      {status === "pendente" && a.pendente_desde !== null && (
        <Notice
          tipo="info"
          testID="assinatura-aviso-pendente"
          texto={t.assinatura.avisoPendente(
            a.motivo_recusa ?? "",
            formatDayBr(pendingLastDay(a.pendente_desde)),
          )}
        />
      )}
      <Dado rotulo={t.assinatura.plano} valor={PLAN_NAME[plano]} testID="assinatura-plano" />
      <Dado rotulo={t.assinatura.status} valor={t.assinatura.statusNome[status]} testID="assinatura-status" />
      {proxima && (
        <Texto testID="assinatura-proxima">
          {t.assinatura.proxima(formatBRL(PLAN_PRICE[proxima.plano] / 100), formatDayBr(proxima.data))}
        </Texto>
      )}
      {status === "cancelada" && a.acesso_ate !== null && (
        <Texto testID="assinatura-proxima">{t.assinatura.acessoAte(formatDayBr(a.acesso_ate))}</Texto>
      )}
      <Dado
        rotulo={t.assinatura.cartao}
        valor={t.assinatura.cartaoFinal(a.cartao.final)}
        testID="assinatura-cartao"
      />
      {downgrade && proxima && (
        <Texto testID="assinatura-downgrade">
          {t.assinatura.downgradeAgendado(PLAN_NAME[downgrade], formatDayBr(proxima.data))}
        </Texto>
      )}
      {acao.erro !== null && aberto !== "cancelar" && (
        <Notice tipo="erro" testID="assinatura-erro" texto={errorMessage(acao.erro)} />
      )}

      {podeMudar && downgrade && (
        <Button
          rotulo={t.assinatura.manter(PLAN_NAME[plano])}
          testID="assinatura-manter"
          ocupado={acao.ocupado}
          onPress={() => void acao.executar(() => mudarPlano({ plano }))}
        />
      )}
      {podeMudar && !downgrade && plano === "basico" && aberto !== "upgrade" && (
        <Button
          rotulo={t.assinatura.mudarPara(PLAN_NAME.premium)}
          testID="assinatura-mudar-premium"
          ocupado={acao.ocupado}
          onPress={() => abrir("upgrade")}
        />
      )}
      {podeMudar && !downgrade && plano === "premium" && (
        <Button
          rotulo={t.assinatura.mudarPara(PLAN_NAME.basico)}
          testID="assinatura-mudar-basico"
          ocupado={acao.ocupado}
          onPress={() => void acao.executar(() => mudarPlano({ plano: "basico" }))}
        />
      )}
      {aberto === "upgrade" && (
        <>
          <Texto testID="assinatura-upgrade-texto">
            {status === "teste"
              ? t.assinatura.confirmarUpgradeTeste
              : t.assinatura.confirmarUpgrade(formatBRL(valorProporcional(a)))}
          </Texto>
          <Button
            rotulo={t.assinatura.confirmarMudanca}
            testID="assinatura-confirmar-mudanca"
            ocupado={acao.ocupado}
            onPress={() => void acao.executar(() => mudarPlano({ plano: "premium" }))}
          />
          <Button tipo="link" rotulo={t.assinatura.fechar} desativado={acao.ocupado} onPress={fechar} />
        </>
      )}
      {status === "pendente" && (
        <Button
          rotulo={t.assinatura.pagarAgora}
          testID="assinatura-pagar-agora"
          ocupado={acao.ocupado}
          onPress={() => void acao.executar(pagarAgora)}
        />
      )}
      {status === "cancelada" && (
        <Button
          rotulo={t.assinatura.reativar}
          testID="assinatura-reativar"
          ocupado={acao.ocupado}
          onPress={() => void acao.executar(reativar)}
        />
      )}
      {aberto === "cartao" ? (
        <CardForm
          resumo={t.assinatura.novoCartao}
          botao={t.assinatura.salvarCartao}
          aoEnviar={async (cartao) => {
            await trocarCartao(cartao);
            fechar();
          }}
          aoFechar={fechar}
        />
      ) : (
        <Button
          tipo="link"
          rotulo={t.assinatura.trocarCartao}
          testID="assinatura-trocar-cartao"
          desativado={acao.ocupado}
          onPress={() => abrir("cartao")}
        />
      )}
      {status !== "cancelada" && (
        <Button
          tipo="link"
          rotulo={t.assinatura.cancelar}
          testID="assinatura-cancelar"
          desativado={acao.ocupado || voltarConfirma === null}
          onPress={() => abrir("cancelar")}
        />
      )}
      {aberto === "cancelar" && (
        <CancelDialog
          texto={
            status === "pendente"
              ? t.assinatura.dialogoTextoPendente
              : t.assinatura.dialogoTexto(formatDayBr(a.periodo_fim))
          }
          erro={acao.erro}
          ocupado={acao.ocupado}
          aoConfirmar={confirmarCancelamento}
          aoFechar={fechar}
          aoVoltar={voltarConfirma === true ? confirmarCancelamento : fechar}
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
});
