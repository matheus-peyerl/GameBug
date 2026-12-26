import type { Order } from "@gamebug/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { setStringAsync } from "expo-clipboard";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { ApiError } from "@/api/client";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { invalidateAccess } from "@/commerce/invalidate";
import { RentalInfo } from "@/commerce/RentalInfo";
import { Linha, Totals } from "@/commerce/Totals";
import { t } from "@/i18n/pt-BR";
import { formatDateTime } from "@/lib/dates";
import { useAction } from "@/lib/useAction";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Price } from "@/ui/Price";
import { Screen } from "@/ui/Screen";
import { useSnackbar } from "@/ui/Snackbar";
import { Dado, Texto } from "@/ui/Texto";

export default function Pedido() {
  const { id, concluido } = useLocalSearchParams<{ id: string; concluido?: string }>();
  const { api, status } = useAuth();
  const client = useQueryClient();
  const avisar = useSnackbar();
  const chave = ["pedido", id];
  const caminho = `/orders/${encodeURIComponent(id)}`;
  const { data, error, refetch } = useQuery({
    queryKey: chave,
    queryFn: () => api.get<Order>(caminho),
    enabled: status === "logado",
  });

  const simular = useAction(async () => {
    try {
      client.setQueryData(chave, await api.post<Order>(`${caminho}/pix/confirm`));
    } catch (e) {
      // O pedido pode ter mudado (ex.: o Pix venceu, ou a confirmação valeu e a resposta se perdeu).
      void refetch();
      throw e;
    } finally {
      for (const k of ["pedidos", "carrinho"]) void client.invalidateQueries({ queryKey: [k] });
      void invalidateAccess(client);
    }
  });
  const copiar = async (codigo: string) => {
    try {
      await setStringAsync(codigo);
      avisar(t.pedidos.copiado);
    } catch {
      avisar(t.pedidos.copiaFalhou);
    }
  };

  if (status !== "logado") return <Redirect href="/login" />;
  if (!data) {
    const inexistente = error instanceof ApiError && error.status === 404;
    return (
      <Screen titulo={t.pedidos.titulo}>
        <BackButton />
        {error === null && <Texto fraco>{t.pedidos.carregando}</Texto>}
        {inexistente && (
          <>
            <Texto>{t.pedidos.naoEncontrado}</Texto>
            <Button rotulo={t.pedidos.voltar} onPress={() => router.dismissTo("/pedidos")} />
          </>
        )}
        {error !== null && !inexistente && (
          <>
            <Notice tipo="erro" texto={t.pedidos.erro} />
            <Button rotulo={t.pedidos.tentarNovamente} onPress={() => void refetch()} />
          </>
        )}
      </Screen>
    );
  }

  // Como no site, o desconto é a diferença entre o subtotal e o total.
  const desconto = data.subtotal - data.total;
  const { pagamento } = data;
  return (
    <Screen titulo={t.pedidos.numero(data.numero)} tituloTestID="pedido-numero">
      <BackButton />
      {concluido === "1" && <Notice tipo="sucesso" testID="pedido-concluido" texto={t.pedidos.concluido} />}
      <Texto testID="pedido-status">{t.pedidos.status[data.status]}</Texto>
      {data.itens.map((i) => (
        <View key={i.jogo_id} testID={`pedido-item-${i.slug}`}>
          <Texto>{i.nome}</Texto>
          <RentalInfo item={i} renovacao={i.renovacao === true} />
          <Price
            preco={i.preco_original}
            promocional={i.preco_pago}
            emPromocao={i.preco_original !== i.preco_pago}
          />
        </View>
      ))}
      <Totals
        area="pedido"
        subtotal={data.subtotal}
        desconto={desconto > 0 ? desconto : null}
        cupom={data.cupom}
        total={data.total}
      />
      <Linha
        rotulo={t.pedidos.pagamento}
        testID="pedido-pagamento"
        valor={
          pagamento.tipo === "cartao" ? t.pedidos.cartao(pagamento.final, pagamento.parcelas) : t.pedidos.pix
        }
      />
      {simular.erro !== null && <Notice tipo="erro" texto={errorMessage(simular.erro)} />}
      {pagamento.tipo === "pix" && data.status === "aguardando_pagamento" && (
        <>
          <Dado rotulo={t.pedidos.pixCodigo} valor={pagamento.codigo} testID="pedido-pix-codigo" />
          <Texto fraco>{t.pedidos.pixPrazo(formatDateTime(pagamento.expira_em))}</Texto>
          <Button
            tipo="link"
            rotulo={t.pedidos.copiar}
            testID="pedido-pix-copiar"
            onPress={() => void copiar(pagamento.codigo)}
          />
          <Button
            rotulo={simular.ocupado ? t.pedidos.simulando : t.pedidos.simular}
            testID="pedido-pix-simular"
            ocupado={simular.ocupado}
            onPress={() => void simular.executar()}
          />
        </>
      )}
    </Screen>
  );
}
