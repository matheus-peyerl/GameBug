import { formatBRL, type GameDetail } from "@gamebug/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { ApiError } from "@/api/client";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { gamePath } from "@/catalog/api";
import { BuyActions } from "@/catalog/BuyActions";
import { Gallery } from "@/catalog/Gallery";
import { Reviews } from "@/catalog/Reviews";
import { CARRINHO } from "@/commerce/useCart";
import { t } from "@/i18n/pt-BR";
import { formatCalendarDay } from "@/lib/dates";
import { useRefocus } from "@/lib/useRefocus";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Price } from "@/ui/Price";
import { Screen } from "@/ui/Screen";
import { Stars } from "@/ui/Stars";
import { Dado, Texto } from "@/ui/Texto";
import { WishlistButton } from "@/wishlist/WishlistButton";

const DIA_MS = 24 * 60 * 60 * 1000;

export default function Jogo() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { api, status, me, recarregar } = useAuth();
  const { data, error, refetch } = useQuery({
    queryKey: ["jogo", slug],
    queryFn: () => api.get<GameDetail>(gamePath(slug)),
    enabled: status === "logado",
  });
  // O acesso e o aluguel mudam em outras telas e com o relógio.
  const client = useQueryClient();
  useRefocus(() => Promise.all([refetch(), client.invalidateQueries({ queryKey: CARRINHO })]));
  // A hora da sessão, para os dias que faltam da promoção.
  useFocusEffect(
    useCallback(() => {
      void recarregar();
    }, [recarregar]),
  );

  if (status !== "logado") return <Redirect href="/login" />;
  if (!data) {
    const inexistente = error instanceof ApiError && error.status === 404;
    return (
      <Screen titulo={t.jogos.titulo}>
        <BackButton />
        {error === null && <Texto fraco>{t.auth.carregando}</Texto>}
        {error !== null && <Notice tipo="erro" texto={errorMessage(error)} />}
        {inexistente ? (
          <Button rotulo={t.detalhe.verTodos} onPress={() => router.dismissTo("/jogos")} />
        ) : (
          error !== null && <Button rotulo={t.detalhe.tentarNovamente} onPress={() => void refetch()} />
        )}
      </Screen>
    );
  }

  const fim = data.promocao_termina_em;
  const agora = me?.sessao.agora;
  const dias =
    data.em_promocao && fim !== null && agora !== undefined
      ? Math.ceil((Date.parse(fim) - Date.parse(agora)) / DIA_MS)
      : 0;
  return (
    <Screen titulo={data.nome}>
      <BackButton />
      <Gallery slug={data.slug} nome={data.nome} />
      <Stars nota={data.nota} />
      <Price preco={data.preco} promocional={data.preco_promocional} emPromocao={data.em_promocao} />
      {dias > 0 && <Texto fraco>{t.detalhe.terminaEm(dias)}</Texto>}
      {data.incluso_na_assinatura && <Texto>{t.detalhe.inclusoNaAssinatura}</Texto>}
      <BuyActions jogo={data} />
      <WishlistButton jogo={data} />
      <Texto>{data.descricao}</Texto>
      <Dado rotulo={t.detalhe.generos} valor={data.generos.map((g) => g.nome).join(", ")} />
      <Dado rotulo={t.detalhe.plataformas} valor={data.plataformas.map((p) => p.nome).join(", ")} />
      <Dado
        rotulo={t.detalhe.classificacaoRotulo}
        valor={data.classificacao === "L" ? t.detalhe.livre : t.detalhe.anos(data.classificacao)}
      />
      <Dado rotulo={t.detalhe.lancamento} valor={formatCalendarDay(data.lancamento)} />
      <Texto>{t.detalhe.aluguel}</Texto>
      <Dado rotulo={t.detalhe.dias(3)} valor={formatBRL(data.aluguel.dias_3)} />
      <Dado rotulo={t.detalhe.dias(7)} valor={formatBRL(data.aluguel.dias_7)} />
      <Dado rotulo={t.detalhe.dias(14)} valor={formatBRL(data.aluguel.dias_14)} />
      {data.planos.length > 0 && (
        <Button
          tipo="link"
          rotulo={t.detalhe.planos(data.planos.map((p) => t.detalhe.planoNome[p]))}
          onPress={() => router.push("/assinatura")}
        />
      )}
      <Reviews slug={slug} aoEnviar={() => void refetch()} />
    </Screen>
  );
}
