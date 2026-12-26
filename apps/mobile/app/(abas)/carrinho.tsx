import { brasiliaDay, type Cart, type CartItem, type PatchCartItem } from "@gamebug/shared";
import { useQueryClient } from "@tanstack/react-query";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/api/errors";
import { CartRow, swipeTarget } from "@/commerce/CartRow";
import { CouponBox } from "@/commerce/CouponBox";
import { Totals } from "@/commerce/Totals";
import { CARRINHO, useCart } from "@/commerce/useCart";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { VARIANTES } from "@/presentation/ids";
import { useVariant } from "@/presentation/useVariant";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { useSnackbar } from "@/ui/Snackbar";
import { Texto } from "@/ui/Texto";

export default function Carrinho() {
  const { cart, erro, recarregar, remover, alterar, aplicarCupom, removerCupom } = useCart();
  const trocado = useVariant(VARIANTES.gesto);
  const avisar = useSnackbar();
  const client = useQueryClient();
  // O servidor conta uma vez só por que o cupom saiu: o aviso fica até a próxima visita ou ação.
  const [avisoCupom, setAvisoCupom] = useState<string | null>(null);
  const novoAviso = cart?.aviso_cupom ?? null;
  useEffect(() => {
    if (novoAviso !== null) setAvisoCupom(novoAviso);
  }, [novoAviso]);

  // Preço, promoção e cupom mudam com o relógio: relê a cada visita.
  useFocusEffect(
    useCallback(() => {
      setAvisoCupom(client.getQueryData<Cart>(CARRINHO)?.aviso_cupom ?? null);
      void recarregar();
    }, [client, recarregar]),
  );

  const remocao = useAction(async (item: CartItem) => {
    const novo = await remover(item.jogo_id);
    setAvisoCupom(novo.aviso_cupom);
    avisar(t.carrinho.removido(item.nome));
  });
  const trocar = async (jogoId: number, corpo: PatchCartItem) => {
    const novo = await alterar(jogoId, corpo);
    setAvisoCupom(novo.aviso_cupom);
  };
  const deslizar = (itens: readonly CartItem[], jogoId: number) => {
    const alvo = swipeTarget(itens, jogoId, trocado === true);
    const item = itens.find((i) => i.jogo_id === alvo);
    return item ? remocao.executar(item) : Promise.resolve();
  };

  if (!cart) {
    return (
      <Screen titulo={t.carrinho.titulo}>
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
  const hoje = brasiliaDay(new Date(cart.agora));
  return (
    <Screen titulo={t.carrinho.titulo}>
      {avisoCupom !== null && <Notice tipo="info" testID="carrinho-aviso" texto={avisoCupom} />}
      {remocao.erro !== null && <Notice tipo="erro" texto={errorMessage(remocao.erro)} />}
      {cart.itens.length === 0 ? (
        <>
          <Texto testID="carrinho-vazio">{t.carrinho.vazio}</Texto>
          <Button rotulo={t.carrinho.verJogos} onPress={() => router.navigate("/jogos")} />
        </>
      ) : (
        <>
          {cart.itens.map((item) => (
            <CartRow
              key={item.jogo_id}
              item={item}
              hoje={hoje}
              alterar={trocar}
              podeDeslizar={trocado !== null}
              aoRemover={() => void remocao.executar(item)}
              aoDeslizar={() => deslizar(cart.itens, item.jogo_id)}
            />
          ))}
          <CouponBox
            aplicado={cart.cupom?.codigo ?? null}
            aplicar={aplicarCupom}
            remover={removerCupom}
            aoMudar={(novo) => setAvisoCupom(novo.aviso_cupom)}
          />
          <Totals
            area="carrinho"
            subtotal={cart.subtotal}
            desconto={cart.cupom ? cart.desconto_cupom : null}
            total={cart.total}
          />
          <Button
            rotulo={t.carrinho.finalizar}
            testID="carrinho-finalizar"
            onPress={() => router.navigate("/checkout")}
          />
        </>
      )}
    </Screen>
  );
}
