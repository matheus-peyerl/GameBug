import { formatBRL, type Order } from "@gamebug/shared";
import { Redirect, router, useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";
import { BackHandler, useWindowDimensions, View } from "react-native";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { CheckoutForm } from "@/commerce/CheckoutForm";
import { RentalInfo } from "@/commerce/RentalInfo";
import { Totals } from "@/commerce/Totals";
import { useCart } from "@/commerce/useCart";
import { t } from "@/i18n/pt-BR";
import { VARIANTES } from "@/presentation/ids";
import { useVariant } from "@/presentation/useVariant";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { useSnackbar } from "@/ui/Snackbar";
import { Texto } from "@/ui/Texto";

export default function Checkout() {
  const { status } = useAuth();
  const { cart, erro, recarregar } = useCart();
  const { width, height } = useWindowDimensions();
  const semEspaco = useVariant(VARIANTES.espacoTeclado);
  const porOrientacao = useVariant(VARIANTES.giro);
  const saida = useVariant(VARIANTES.voltar);
  const livre = useVariant(VARIANTES.envio);
  const criado = useRef(false);
  const avisar = useSnackbar();

  // Dá para sair com o pagamento em andamento: a resposta só troca de tela se esta ainda estiver aberta.
  const aberta = useRef(false);
  useFocusEffect(
    useCallback(() => {
      aberta.current = true;
      return () => {
        aberta.current = false;
      };
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      if (saida !== true) return;
      const escuta = BackHandler.addEventListener("hardwareBackPress", () => {
        BackHandler.exitApp();
        return true;
      });
      return () => escuta.remove();
    }, [saida]),
  );

  // Só abre com itens; depois de criado o pedido, o carrinho vazio é o esperado.
  const vazio = cart?.itens.length === 0;
  useFocusEffect(
    useCallback(() => {
      if (vazio && !criado.current) router.dismissTo("/carrinho");
    }, [vazio]),
  );

  if (status !== "logado") return <Redirect href="/login" />;
  const pronto = semEspaco !== null && porOrientacao !== null && saida !== null && livre !== null;
  if (!cart || !pronto) {
    return (
      <Screen titulo={t.checkout.titulo}>
        <BackButton />
        {erro === null ? (
          <Texto fraco>{t.carrinho.carregando}</Texto>
        ) : (
          <>
            <Notice tipo="erro" texto={t.carrinho.erro} />
            <Button rotulo={t.carrinho.tentarNovamente} onPress={() => void recarregar()} />
          </>
        )}
      </Screen>
    );
  }

  const concluir = (pedido: Order) => {
    if (!aberta.current) return avisar(t.checkout.concluidoFora(pedido.numero, pedido.status === "pago"));
    router.replace({
      pathname: "/pedido/[id]",
      params: { id: pedido.id, ...(pedido.status === "pago" ? { concluido: "1" } : {}) },
    });
  };

  return (
    <Screen titulo={t.checkout.titulo} evitarTeclado={!semEspaco}>
      <BackButton />
      <Texto>{t.checkout.resumo}</Texto>
      {cart.itens.map((i) => (
        <View key={i.jogo_id}>
          <Texto>{`${i.nome} — ${formatBRL(i.preco_vigente)}`}</Texto>
          <RentalInfo item={i} renovacao={i.renovacao_de !== null} />
        </View>
      ))}
      <Totals
        area="checkout"
        subtotal={cart.subtotal}
        desconto={cart.cupom ? cart.desconto_cupom : null}
        cupom={cart.cupom?.codigo ?? null}
        total={cart.total}
      />
      <Texto fraco>{t.checkout.aviso}</Texto>
      <CheckoutForm
        key={porOrientacao && width > height ? "paisagem" : "retrato"}
        cart={cart}
        livre={livre}
        aoCriar={() => {
          criado.current = true;
        }}
        aoConcluir={concluir}
        aoFalharFora={(e) => {
          if (aberta.current) return false;
          avisar(errorMessage(e));
          return true;
        }}
      />
    </Screen>
  );
}
