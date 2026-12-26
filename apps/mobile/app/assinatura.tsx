import { formatBRL, formatDayBr, PLAN_NAME, type PlanInfo, trialEnd } from "@gamebug/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { useState } from "react";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { invalidateAccess, PLANOS } from "@/commerce/invalidate";
import { t } from "@/i18n/pt-BR";
import { useRefocus } from "@/lib/useRefocus";
import { useSubscription } from "@/library/useAccess";
import { CardForm } from "@/subscription/CardForm";
import { Charges } from "@/subscription/Charges";
import { MySubscription } from "@/subscription/MySubscription";
import { PlanCard } from "@/subscription/PlanCard";
import { useSubscriptionActions } from "@/subscription/useSubscriptionActions";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";

interface Escolha {
  readonly plano: PlanInfo;
  readonly teste: boolean;
}

function resumo({ plano, teste }: Escolha): string {
  const valor = formatBRL(plano.preco);
  return teste && plano.hoje !== undefined
    ? t.assinatura.resumoTeste(formatDayBr(trialEnd(plano.hoje)), valor)
    : t.assinatura.resumoPlano(PLAN_NAME[plano.id], valor);
}

/** Minha assinatura, histórico e planos. As cobranças andam com o relógio: relê a cada visita e ao puxar. */
export default function Assinatura() {
  const { api, status } = useAuth();
  const client = useQueryClient();
  const { assinar } = useSubscriptionActions();
  const [escolha, setEscolha] = useState<Escolha | null>(null);
  const planos = useQuery({
    queryKey: PLANOS,
    queryFn: () => api.get<PlanInfo[]>("/plans"),
    enabled: status === "logado",
  });
  const assinatura = useSubscription();
  const reler = () => invalidateAccess(client);
  useRefocus(reler);

  if (status !== "logado") return <Redirect href="/login" />;
  const erro = planos.error ?? assinatura.error;
  if (!planos.data || assinatura.data === undefined) {
    return (
      <Screen titulo={t.assinatura.titulo}>
        <BackButton />
        {erro === null ? (
          <Texto fraco>{t.assinatura.carregando}</Texto>
        ) : (
          <>
            <Notice tipo="erro" texto={t.assinatura.erro} />
            <Button rotulo={t.assinatura.tentarNovamente} onPress={() => void reler()} />
          </>
        )}
      </Screen>
    );
  }

  const atual = assinatura.data?.status === "encerrada" ? null : assinatura.data;
  return (
    <Screen titulo={t.assinatura.titulo} aoAtualizar={reler}>
      <BackButton />
      <Texto fraco>{t.assinatura.intro}</Texto>
      {erro !== null && <Notice tipo="erro" texto={errorMessage(erro)} />}
      {atual && <MySubscription key={`${atual.id}-${atual.status}-${atual.plano}`} assinatura={atual} />}
      {escolha && !atual && (
        <CardForm
          key={`${escolha.plano.id}-${escolha.teste}`}
          resumo={resumo(escolha)}
          botao={t.assinatura.confirmar}
          aoEnviar={async (cartao) => {
            await assinar({ plano: escolha.plano.id, teste_gratis: escolha.teste, cartao });
            setEscolha(null);
          }}
          aoFechar={() => setEscolha(null)}
        />
      )}
      {(atual || !escolha) &&
        planos.data.map((p) => (
          <PlanCard
            key={p.id}
            plano={p}
            atual={atual?.plano === p.id}
            podeAssinar={!atual}
            aoEscolher={(teste) => setEscolha({ plano: p, teste })}
          />
        ))}
      <Charges />
    </Screen>
  );
}
