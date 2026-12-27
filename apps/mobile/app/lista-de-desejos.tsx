import { Redirect, router } from "expo-router";
import { useState } from "react";
import { AccessibilityInfo } from "react-native";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { useCart } from "@/commerce/useCart";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { useRefocus } from "@/lib/useRefocus";
import { VARIANTES } from "@/presentation/ids";
import { useVariant } from "@/presentation/useVariant";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";
import { useScrollControl } from "@/ui/useScrollControl";
import { DragList } from "@/wishlist/DragList";
import { mover } from "@/wishlist/reorder";
import { useWishlist } from "@/wishlist/useWishlist";
import { WishlistRow } from "@/wishlist/WishlistRow";

export default function ListaDeDesejos() {
  const { status } = useAuth();
  const { lista, erro, reler, ordenar, remover } = useWishlist();
  const { cart, adicionar, recarregar } = useCart();
  const recuo = useVariant(VARIANTES.soltar);
  const rolagem = useScrollControl();
  const [erroOrdem, setErroOrdem] = useState<unknown>(null);
  const relerTudo = () => Promise.all([reler(), recarregar()]);
  useRefocus(relerTudo);
  const acao = useAction(async (tarefa: () => Promise<unknown>) => {
    setErroOrdem(null);
    await tarefa();
  });

  if (status !== "logado") return <Redirect href="/login" />;
  const reordenar = async (de: number, para: number) => {
    if (!lista || de === para) return;
    acao.limpar();
    setErroOrdem(null);
    try {
      await ordenar(mover(lista, de, para));
    } catch (e) {
      setErroOrdem(e);
    }
  };
  const falha = erroOrdem ?? acao.erro;
  return (
    <Screen titulo={t.desejos.titulo} aoAtualizar={relerTudo} rolagem={rolagem}>
      <BackButton />
      {!lista && erro === null && <Texto fraco>{t.desejos.carregando}</Texto>}
      {!lista && erro !== null && (
        <>
          <Notice tipo="erro" texto={t.desejos.erro} />
          <Button rotulo={t.desejos.tentarNovamente} onPress={() => void reler()} />
        </>
      )}
      {falha !== null && <Notice tipo="erro" texto={errorMessage(falha)} />}
      {lista?.length === 0 && (
        <>
          <Texto>{t.desejos.vazia}</Texto>
          <Button rotulo={t.desejos.verJogos} onPress={() => router.dismissTo("/jogos")} />
        </>
      )}
      {lista !== undefined && lista.length > 0 && (
        <DragList
          rolagem={rolagem}
          aoSoltar={(de, para) => void reordenar(de, recuo ? Math.max(0, para - 1) : para)}
          aoMover={(de, para) => {
            const nome = lista[de]?.nome ?? "";
            AccessibilityInfo.announceForAccessibility(t.desejos.moveu(nome, para + 1, lista.length));
            void reordenar(de, para);
          }}
          linhas={lista.map((item) => ({
            id: item.jogo_id,
            nome: item.nome,
            conteudo: (
              <WishlistRow
                item={item}
                noCarrinho={cart ? cart.itens.some((c) => c.jogo_id === item.jogo_id) : null}
                ocupado={acao.ocupado}
                aoComprar={() => void acao.executar(() => adicionar(item.jogo_id))}
                aoRemover={() => void acao.executar(() => remover(item.jogo_id))}
              />
            ),
          }))}
        />
      )}
    </Screen>
  );
}
