import { formatDayBr } from "@gamebug/shared";
import { t } from "@/i18n/pt-BR";
import { Texto } from "@/ui/Texto";

interface Props {
  readonly item: {
    readonly tipo: "compra" | "aluguel";
    readonly dias: number | null;
    readonly inicio: string | null;
    readonly ultimo_dia: string | null;
  };
  readonly renovacao: boolean;
}

/** Período e datas de um item de aluguel; nada, se for compra. */
export function RentalInfo({ item, renovacao }: Props) {
  const { tipo, dias, inicio, ultimo_dia: ultimo } = item;
  if (tipo !== "aluguel" || dias === null || ultimo === null) return null;
  return (
    <Texto fraco>
      {renovacao || inicio === null
        ? t.aluguel.resumoRenovacao(dias, formatDayBr(ultimo))
        : t.aluguel.resumo(dias, formatDayBr(inicio), formatDayBr(ultimo))}
    </Texto>
  );
}
