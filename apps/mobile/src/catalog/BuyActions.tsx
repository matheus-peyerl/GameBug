import type { GameDetail } from "@gamebug/shared";
import { router } from "expo-router";
import { useState } from "react";
import { errorMessage } from "@/api/errors";
import { RentPanel } from "@/commerce/RentPanel";
import { useCart } from "@/commerce/useCart";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { useSnackbar } from "@/ui/Snackbar";
import { Texto } from "@/ui/Texto";

/** Jogar (pelo plano), Comprar e Alugar, ou por que não dá. */
export function BuyActions({ jogo }: { jogo: GameDetail }) {
  const { cart, adicionar } = useCart();
  const avisar = useSnackbar();
  const compra = useAction(async () => {
    await adicionar(jogo.id);
    avisar(t.detalhe.adicionado);
  });
  const [painel, setPainel] = useState(false);
  const item = cart?.itens.find((i) => i.jogo_id === jogo.id);
  const noCarrinho = item !== undefined;
  const incluso = jogo.incluso_na_assinatura;
  const podeAlugar = !jogo.na_biblioteca && !noCarrinho && !incluso && cart !== undefined;
  const dica = incluso ? t.detalhe.alugarInclusoDica : item?.tipo === "compra" ? t.aluguel.dicaCompra : null;
  const rotulo = jogo.na_biblioteca
    ? t.detalhe.naBiblioteca
    : noCarrinho
      ? t.detalhe.noCarrinho
      : compra.ocupado
        ? t.detalhe.adicionando
        : t.detalhe.comprar;
  return (
    <>
      {incluso && (
        <Button
          rotulo={t.biblioteca.jogar}
          onPress={() => router.push(`/jogar/${encodeURIComponent(jogo.slug)}`)}
        />
      )}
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
      <Button
        rotulo={item?.tipo === "aluguel" ? t.detalhe.noCarrinho : t.detalhe.alugar}
        desativado={!podeAlugar}
        aberto={podeAlugar && painel}
        onPress={() => setPainel((v) => !v)}
      />
      {dica !== null && <Texto fraco>{dica}</Texto>}
      {podeAlugar && painel && <RentPanel jogo={jogo} />}
    </>
  );
}
