import { type CartItem, type PatchCartItem, RENTAL_DAYS } from "@gamebug/shared";
import { errorMessage, fieldErrors } from "@/api/errors";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Select } from "@/ui/Select";
import { StartField, startError } from "./StartField";

const PERIODOS = RENTAL_DAYS.map((n) => ({ valor: n, rotulo: t.detalhe.dias(n) }));

interface Props {
  readonly item: CartItem;
  readonly hoje: string;
  readonly alterar: (jogoId: number, corpo: PatchCartItem) => Promise<unknown>;
}

/** Troca do período e do início de um aluguel no carrinho. A renovação só tem período. */
export function RentalEditor({ item, hoje, alterar }: Props) {
  const troca = useAction(async (corpo: PatchCartItem) => {
    await alterar(item.jogo_id, corpo);
  });
  const { dias, inicio, slug } = item;
  if (item.tipo !== "aluguel" || dias === null) return null;
  const campos = fieldErrors(troca.erro);
  const doInicio = campos["inicio"];
  const geral = troca.erro !== null && doInicio === undefined;
  return (
    <>
      <Select
        rotulo={t.carrinho.periodoDe(item.nome)}
        testID={`carrinho-item-${slug}-periodo`}
        valor={dias}
        opcoes={PERIODOS}
        desativado={troca.ocupado}
        onChange={(n) => {
          if (n !== dias) void troca.executar({ dias: n });
        }}
        erro={geral ? (campos["dias"] ?? errorMessage(troca.erro)) : undefined}
      />
      {inicio !== null && (
        <StartField
          testID={`carrinho-item-${slug}-inicio`}
          valor={inicio}
          hoje={hoje}
          desativado={troca.ocupado}
          onChange={(dia) => {
            if (dia !== inicio) void troca.executar({ inicio: dia });
          }}
          erro={doInicio ?? startError(inicio, hoje)}
        />
      )}
    </>
  );
}
