import { filterLibrary, formatDayBr, type LibraryOrder, pendingLastDay } from "@gamebug/shared";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { errorMessage } from "@/api/errors";
import { t } from "@/i18n/pt-BR";
import { formatDay } from "@/lib/dates";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Texto } from "@/ui/Texto";
import { LibraryRow } from "./LibraryRow";
import { RentalRow } from "./RentalRow";
import { useLibrary, useRentals, useSubscription } from "./useAccess";

export interface Filtro {
  readonly busca: string;
  readonly ordem: LibraryOrder;
}

/** Sem dados: carregando ou erro. Com dados que não puderam ser relidos: a lista de antes, com o aviso. */
function Estado<T>(p: {
  q: { data: T | undefined; error: unknown; refetch: () => unknown };
  children: (dados: T) => ReactNode;
}) {
  const { data, error, refetch } = p.q;
  if (data === undefined) {
    if (error === null) return <Texto fraco>{t.biblioteca.carregando}</Texto>;
    return (
      <>
        <Notice tipo="erro" texto={t.biblioteca.erro} />
        <Button rotulo={t.biblioteca.tentarNovamente} onPress={() => void refetch()} />
      </>
    );
  }
  return (
    <>
      {error !== null && <Notice tipo="erro" texto={errorMessage(error)} />}
      {p.children(data)}
    </>
  );
}

function Vazia({ texto }: { texto: string }) {
  return (
    <>
      <Texto>{texto}</Texto>
      <Button rotulo={t.biblioteca.verJogos} onPress={() => router.navigate("/jogos")} />
    </>
  );
}

const SemResultado = ({ busca }: { busca: string }) => (
  <Texto>{t.biblioteca.semResultado(busca.trim())}</Texto>
);

export function Comprados({ busca, ordem }: Filtro) {
  return (
    <Estado q={useLibrary()}>
      {({ comprados }) => {
        if (comprados.length === 0) return <Vazia texto={t.biblioteca.vazia} />;
        const lista = filterLibrary(comprados, busca, ordem, (i) => i.comprado_em);
        if (lista.length === 0) return <SemResultado busca={busca} />;
        return lista.map((i) => (
          <LibraryRow
            key={i.jogo_id}
            slug={i.slug}
            nome={i.nome}
            linhas={[t.biblioteca.compradoEm(formatDay(i.comprado_em))]}
            podeJogar
          />
        ));
      }}
    </Estado>
  );
}

export function Alugados({ busca, ordem }: Filtro) {
  return (
    <Estado q={useRentals()}>
      {(alugados) => {
        if (alugados.length === 0) return <Vazia texto={t.biblioteca.vaziaAlugados} />;
        const lista = filterLibrary(alugados, busca, ordem, (a) => a.comeca_em);
        if (lista.length === 0) return <SemResultado busca={busca} />;
        return lista.map((a) => <RentalRow key={a.id} aluguel={a} />);
      }}
    </Estado>
  );
}

export function DoPlano({ busca, ordem }: Filtro) {
  const q = useLibrary();
  const plano = q.data?.do_plano;
  const pendente = plano !== undefined && !plano.acesso && plano.jogos.length > 0;
  const assinatura = useSubscription(pendente);
  return (
    <Estado q={q}>
      {({ do_plano: { acesso, jogos } }) => {
        const verAssinatura = (
          <Button rotulo={t.biblioteca.verAssinatura} onPress={() => router.push("/assinatura")} />
        );
        if (jogos.length === 0) {
          return (
            <>
              <Texto>{t.biblioteca.semAssinatura}</Texto>
              {verAssinatura}
            </>
          );
        }
        const a = assinatura.data;
        const lista = filterLibrary(jogos, busca, ordem, null);
        return (
          <>
            {pendente && !assinatura.isPending && (
              <>
                <Notice
                  tipo="info"
                  texto={
                    a?.pendente_desde
                      ? t.assinatura.avisoPendente(
                          a.motivo_recusa ?? "",
                          formatDayBr(pendingLastDay(a.pendente_desde)),
                        )
                      : t.biblioteca.pendente
                  }
                />
                {verAssinatura}
              </>
            )}
            {lista.length === 0 && <SemResultado busca={busca} />}
            {lista.map((i) => (
              <LibraryRow key={i.jogo_id} slug={i.slug} nome={i.nome} podeJogar={acesso} />
            ))}
          </>
        );
      }}
    </Estado>
  );
}
