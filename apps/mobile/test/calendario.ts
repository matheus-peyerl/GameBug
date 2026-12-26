import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { act } from "@testing-library/react-native";

const abrir = DateTimePickerAndroid.open as jest.Mock;
type Opcoes = Parameters<typeof DateTimePickerAndroid.open>[0];

/** As opções com que o app abriu o calendário pela última vez. */
export function calendario(): Opcoes {
  const ultima = abrir.mock.calls.at(-1) as [Opcoes] | undefined;
  if (!ultima) throw new Error("O calendário não foi aberto");
  return ultima[0];
}

/**
 * O dia que o calendário do Android mostra para uma data: sempre no fuso do aparelho. Com `timeZoneName`, os
 * dias desativados sairiam deslocados, porque o `DatePicker` lê os limites no fuso do aparelho.
 */
export function diaMostrado(data: Date | undefined): string {
  if (!data) throw new Error("Sem data");
  if (calendario().timeZoneName !== undefined) throw new Error("O calendário usaria outro fuso nos limites");
  const p = (n: number) => String(n).padStart(2, "0");
  return `${data.getFullYear()}-${p(data.getMonth() + 1)}-${p(data.getDate())}`;
}

/** Confirma um dia (`AAAA-MM-DD`) no calendário aberto, no fuso do aparelho. */
export async function escolherDia(dia: string) {
  const { onValueChange } = calendario();
  const [a = 0, m = 0, d = 0] = dia.split("-").map(Number);
  // Perto da virada do dia, para pegar quem converta para UTC.
  const data = new Date(a, m - 1, d, 23, 30);
  await act(() => onValueChange?.({ nativeEvent: { timestamp: data.getTime(), utcOffset: 0 } }, data));
}
