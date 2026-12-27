import type { GameDetail, PlayResponse } from "@gamebug/shared";
import { useQuery } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useWindowDimensions } from "react-native";
import { ApiError } from "@/api/client";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { gamePath } from "@/catalog/api";
import { JOGO } from "@/commerce/invalidate";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Match } from "@/library/Match";
import { VARIANTES } from "@/presentation/ids";
import { useVariant } from "@/presentation/useVariant";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";

/** O servidor respondeu que não: tentar de novo daria no mesmo. */
const recusado = (e: unknown) => e instanceof ApiError && e.status < 500;

/** Pede o acesso ao abrir e, com ele, mostra o minijogo. */
export default function Jogar() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { api, status } = useAuth();
  const { width, height } = useWindowDimensions();
  const porOrientacao = useVariant(VARIANTES.giroJogo);
  const [liberado, setLiberado] = useState(false);
  const jogo = useQuery({
    queryKey: [...JOGO, slug],
    queryFn: () => api.get<GameDetail>(gamePath(slug)),
    enabled: status === "logado",
  });
  const acesso = useAction(async (id: number) => {
    await api.post<PlayResponse>(`/library/${id}/play`);
    setLiberado(true);
  });

  const id = jogo.data?.id;
  const pedido = useRef<number | null>(null);
  const { executar } = acesso;
  useEffect(() => {
    // Uma vez por abertura.
    if (id === undefined || pedido.current === id) return;
    pedido.current = id;
    void executar(id);
  }, [id, executar]);

  if (status !== "logado") return <Redirect href="/login" />;
  const erro = jogo.data ? acesso.erro : jogo.error;
  const biblioteca = () => router.dismissTo("/biblioteca");
  if (!jogo.data || !liberado || porOrientacao === null) {
    return (
      <Screen titulo={jogo.data?.nome ?? t.biblioteca.jogar}>
        <BackButton />
        {erro === null ? (
          <Texto fraco>{t.jogar.carregando}</Texto>
        ) : (
          <>
            <Notice tipo="erro" texto={errorMessage(erro)} />
            {!recusado(erro) && (
              <Button
                rotulo={t.tentarDeNovo}
                onPress={() => void (id === undefined ? jogo.refetch() : executar(id))}
              />
            )}
            <Button tipo="link" rotulo={t.jogar.voltar} onPress={biblioteca} />
          </>
        )}
      </Screen>
    );
  }
  return (
    <Screen titulo={jogo.data.nome}>
      <Match
        key={porOrientacao && width > height ? "paisagem" : "retrato"}
        slug={jogo.data.slug}
        nome={jogo.data.nome}
      />
      <Button rotulo={t.jogar.sair} onPress={biblioteca} />
    </Screen>
  );
}
