import { addDays, brasiliaDay, formatBRL, formatDayBr, type GameDetail, RENTAL_DAYS } from "@gamebug/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError } from "@/api/client";
import { errorMessage, fieldErrors } from "@/api/errors";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { RadioGroup } from "@/ui/RadioGroup";
import { useSnackbar } from "@/ui/Snackbar";
import { Texto } from "@/ui/Texto";
import { invalidateAccess } from "./invalidate";
import { StartField, startError } from "./StartField";
import { useCart } from "./useCart";

type Jogo = Pick<GameDetail, "id" | "aluguel" | "aluguel_atual">;

/** Painel de aluguel: período, início e vencimento; com um aluguel em curso, só o período da renovação. */
export function RentPanel({ jogo }: { jogo: Jogo }) {
  const { cart, erro, recarregar, alugar, renovar } = useCart();
  const client = useQueryClient();
  const avisar = useSnackbar();
  const [dias, setDias] = useState<number | null>(null);
  /** null: o hoje da sessão, mesmo que ele mude com o painel aberto. */
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [tentou, setTentou] = useState(false);
  const atual = jogo.aluguel_atual;

  const envio = useAction(async (n: number, inicio: string) => {
    try {
      await (atual ? renovar(atual.id, n) : alugar(jogo.id, n, inicio));
      avisar(t.detalhe.adicionado);
    } catch (e) {
      // O aluguel venceu, o jogo já é da pessoa ou está no carrinho, ou o dia virou: o que o painel mostra é velho.
      if (e instanceof ApiError && (e.status === 409 || e.status === 422)) {
        void invalidateAccess(client);
        void recarregar();
      }
      throw e;
    }
  });

  if (!cart) {
    return erro === null ? (
      <Texto fraco>{t.aluguel.carregando}</Texto>
    ) : (
      <>
        <Notice tipo="erro" texto={errorMessage(erro)} />
        <Button tipo="link" rotulo={t.tentarDeNovo} onPress={() => void recarregar()} />
      </>
    );
  }

  const hoje = brasiliaDay(new Date(cart.agora));
  const inicio = escolhido ?? hoje;
  const erroInicio = atual ? undefined : startError(inicio, hoje);
  const campos = fieldErrors(envio.erro);
  const semCampo = envio.erro !== null && campos["dias"] === undefined && campos["inicio"] === undefined;
  return (
    <>
      {atual && (
        <Texto>{t.aluguel.alugadoAte(formatDayBr(addDays(brasiliaDay(new Date(atual.vence_em)), -1)))}</Texto>
      )}
      <RadioGroup
        rotulo={t.aluguel.periodo}
        valor={dias}
        opcoes={RENTAL_DAYS.map((n) => ({
          valor: n,
          rotulo: `${t.detalhe.dias(n)} — ${formatBRL(jogo.aluguel[`dias_${n}`])}`,
        }))}
        onChange={(n) => {
          envio.limpar();
          setDias(n);
        }}
        erro={tentou && dias === null ? t.aluguel.erroPeriodo : campos["dias"]}
      />
      {!atual && (
        <StartField
          valor={inicio}
          hoje={hoje}
          onChange={(dia) => {
            envio.limpar();
            setEscolhido(dia);
          }}
          erro={erroInicio ?? campos["inicio"]}
        />
      )}
      {!atual && dias !== null && erroInicio === undefined && (
        <Texto>{t.aluguel.vence(formatDayBr(addDays(inicio, dias)))}</Texto>
      )}
      {semCampo && <Notice tipo="erro" texto={errorMessage(envio.erro)} />}
      <Button
        rotulo={
          atual
            ? envio.ocupado
              ? t.aluguel.renovando
              : t.aluguel.renovar
            : envio.ocupado
              ? t.aluguel.adicionando
              : t.aluguel.adicionar
        }
        ocupado={envio.ocupado}
        onPress={() => {
          setTentou(true);
          if (dias !== null && erroInicio === undefined) void envio.executar(dias, inicio);
        }}
      />
    </>
  );
}
