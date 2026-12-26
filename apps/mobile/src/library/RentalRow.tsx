import { brasiliaDay, formatDayBr, type GameDetail, type Rental } from "@gamebug/shared";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { gamePath } from "@/catalog/api";
import { JOGO } from "@/commerce/invalidate";
import { RentPanel } from "@/commerce/RentPanel";
import { useCart } from "@/commerce/useCart";
import { t } from "@/i18n/pt-BR";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Texto } from "@/ui/Texto";
import { LibraryRow } from "./LibraryRow";

const diaBr = (iso: string) => formatDayBr(brasiliaDay(new Date(iso)));

function datas(a: Rental): string[] {
  switch (a.status) {
    case "agendado":
      return [t.biblioteca.comecaEm(formatDayBr(a.inicio))];
    case "ativo":
      return [t.biblioteca.venceEm(diaBr(a.vence_em)), t.biblioteca.faltam(a.dias_restantes)];
    case "expirado":
      return [t.biblioteca.expirouEm(diaBr(a.vence_em))];
    case "encerrado":
      return [t.biblioteca.compradoEm(diaBr(a.encerrado_em ?? a.vence_em))];
  }
}

export function RentalRow({ aluguel: a }: { aluguel: Rental }) {
  const [renovando, setRenovando] = useState(false);
  const podeRenovar = a.status === "ativo" || a.status === "agendado";
  const aberto = podeRenovar && renovando;
  return (
    <LibraryRow
      slug={a.slug}
      nome={a.nome}
      linhas={[t.biblioteca.status[a.status], ...datas(a)]}
      podeJogar={a.status === "ativo"}
    >
      {podeRenovar && (
        <Button
          tipo="link"
          rotulo={aberto ? t.biblioteca.fecharRenovacao : t.biblioteca.renovar}
          nomeAcessivel={aberto ? t.biblioteca.fecharRenovacao : `${t.biblioteca.renovar} ${a.nome}`}
          aberto={aberto}
          onPress={() => setRenovando((v) => !v)}
        />
      )}
      {a.status === "expirado" && (
        <Button
          tipo="link"
          rotulo={t.biblioteca.alugarDeNovo}
          nomeAcessivel={t.biblioteca.alugarJogoDeNovo(a.nome)}
          onPress={() => router.push(`/jogo/${encodeURIComponent(a.slug)}`)}
        />
      )}
      {aberto && <Renovacao aluguel={a} />}
    </LibraryRow>
  );
}

/** O painel de renovação do detalhe; com o jogo já no carrinho, o caminho até ele. */
function Renovacao({ aluguel }: { aluguel: Rental }) {
  const { api } = useAuth();
  const { cart } = useCart();
  const { data, error, refetch } = useQuery({
    queryKey: [...JOGO, aluguel.slug],
    queryFn: () => api.get<GameDetail>(gamePath(aluguel.slug)),
  });
  if (cart?.itens.some((i) => i.jogo_id === aluguel.jogo_id)) {
    return (
      <>
        <Texto fraco>{t.detalhe.noCarrinho}</Texto>
        <Button tipo="link" rotulo={t.detalhe.verCarrinho} onPress={() => router.navigate("/carrinho")} />
      </>
    );
  }
  if (data) {
    // O detalhe guardado pode ser de antes deste aluguel: quem vale é o da linha.
    const { id, vence_em } = aluguel;
    const status = aluguel.status === "agendado" ? "agendado" : "ativo";
    return <RentPanel jogo={{ ...data, aluguel_atual: { id, status, vence_em } }} />;
  }
  if (error === null) return <Texto fraco>{t.biblioteca.carregando}</Texto>;
  return (
    <>
      <Notice tipo="erro" texto={errorMessage(error)} />
      <Button tipo="link" rotulo={t.tentarDeNovo} onPress={() => void refetch()} />
    </>
  );
}
