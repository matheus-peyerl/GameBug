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

/** Confirma um dia (`AAAA-MM-DD`) no calendário aberto: o Android devolve a meia-noite do fuso pedido. */
export async function escolherDia(dia: string) {
  const { onValueChange, timeZoneName } = calendario();
  if (timeZoneName !== "UTC") throw new Error("O calendário usaria o fuso do aparelho");
  const data = new Date(`${dia}T00:00:00.000Z`);
  await act(() => onValueChange?.({ nativeEvent: { timestamp: data.getTime(), utcOffset: 0 } }, data));
}
