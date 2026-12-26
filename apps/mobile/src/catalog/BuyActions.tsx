import type { GameDetail } from "@gamebug/shared";
import { router } from "expo-router";
import { errorMessage } from "@/api/errors";
import { useCart } from "@/commerce/useCart";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { useSnackbar } from "@/ui/Snackbar";
import { Texto } from "@/ui/Texto";

/** Comprar (ou por que não dá) e Alugar, que ainda não está no app. */
export function BuyActions({ jogo }: { jogo: GameDetail }) {
  const { cart, adicionar } = useCart();
  const avisar = useSnackbar();
  const compra = useAction(async () => {
    await adicionar(jogo.id);
    avisar(t.detalhe.adicionado);
  });
  const noCarrinho = cart?.itens.some((i) => i.jogo_id === jogo.id) ?? false;
  const rotulo = jogo.na_biblioteca
    ? t.detalhe.naBiblioteca
    : noCarrinho
      ? t.detalhe.noCarrinho
      : compra.ocupado
        ? t.detalhe.adicionando
        : t.detalhe.comprar;
  return (
    <>
      <Button
        rotulo={rotulo}
        ocupado={compra.ocupado}
        // Até o carrinho chegar, não dá para saber se o jogo já está nele.
        desativado={jogo.na_biblioteca || noCarrinho || cart === undefined}
        onPress={() => void compra.executar()}
      />
      {noCarrinho && (
        <Button tipo="link" rotulo={t.detalhe.verCarrinho} onPress={() => router.dismissTo("/carrinho")} />
      )}
      {compra.erro !== null && <Notice tipo="erro" texto={errorMessage(compra.erro)} />}
      <Button rotulo={t.detalhe.alugar} desativado onPress={() => undefined} />
      <Texto fraco>{t.detalhe.emBreve}</Texto>
    </>
  );
}
