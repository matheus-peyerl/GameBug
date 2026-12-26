import { addDays } from "@gamebug/shared";
import { t } from "@/i18n/pt-BR";
import { VARIANTES } from "@/presentation/ids";
import { useVariant } from "@/presentation/useVariant";
import { DateField } from "@/ui/DateField";

/** O início vai de hoje até este número de dias depois. */
const LIMITE_INICIO = 30;

/** Por que `inicio` não vale mais; o calendário não deixa escolher fora da faixa, mas o relógio anda. */
export function startError(inicio: string, hoje: string): string | undefined {
  if (inicio < hoje) return t.aluguel.erroPassado;
  return inicio > addDays(hoje, LIMITE_INICIO) ? t.aluguel.erroLimite : undefined;
}

interface Props {
  readonly valor: string;
  /** O dia de Brasília do relógio da sessão. */
  readonly hoje: string;
  readonly onChange: (dia: string) => void;
  readonly erro?: string | undefined;
  readonly desativado?: boolean;
  readonly testID?: string;
}

/** Início de um aluguel, no painel do detalhe e no carrinho. */
export function StartField({ hoje, onChange, desativado = false, ...campo }: Props) {
  const recuo = useVariant(VARIANTES.data);
  return (
    <DateField
      {...campo}
      rotulo={t.aluguel.inicio}
      min={hoje}
      max={addDays(hoje, LIMITE_INICIO)}
      desativado={desativado || recuo === null}
      onChange={(dia) => onChange(recuo === true ? addDays(dia, -1) : dia)}
    />
  );
}
