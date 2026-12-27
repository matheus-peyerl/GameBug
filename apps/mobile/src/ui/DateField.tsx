import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { formatDayBr } from "@gamebug/shared";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { t } from "@/i18n/pt-BR";
import { cores } from "./theme";

interface Props {
  readonly rotulo: string;
  /** Dias de calendário, `AAAA-MM-DD`. */
  readonly valor: string;
  readonly min: string;
  readonly max: string;
  readonly onChange: (dia: string) => void;
  readonly erro?: string | undefined;
  readonly desativado?: boolean;
  readonly testID?: string;
}

/**
 * O calendário do Android só conhece o fuso do aparelho. O dia entra e sai dele como dia, mês e ano locais (ao
 * meio-dia, longe da virada), e assim o fuso não muda nem o dia nem os que ficam desativados.
 */
function paraCalendario(dia: string): Date {
  const [ano = 0, mes = 1, d = 1] = dia.split("-").map(Number);
  return new Date(ano, mes - 1, d, 12);
}
const dois = (n: number) => String(n).padStart(2, "0");
const doCalendario = (data: Date) =>
  `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;

/** Campo de data que abre o calendário do Android. Não aceita digitação. */
export function DateField({ rotulo, valor, min, max, onChange, erro, desativado = false, testID }: Props) {
  const abrir = () =>
    DateTimePickerAndroid.open({
      mode: "date",
      value: paraCalendario(valor),
      minimumDate: paraCalendario(min),
      maximumDate: paraCalendario(max),
      positiveButton: { label: t.calendario.ok },
      negativeButton: { label: t.calendario.cancelar },
      onValueChange: (_, data) => onChange(doCalendario(data)),
      onDismiss: () => undefined,
    });
  return (
    <View style={estilos.campo}>
      <Text style={estilos.rotulo}>{rotulo}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${rotulo}: ${formatDayBr(valor)}`}
        accessibilityHint={t.calendario.dica}
        accessibilityState={{ disabled: desativado }}
        disabled={desativado}
        onPress={abrir}
        style={[estilos.entrada, erro !== undefined && estilos.comErro]}
        {...(testID === undefined ? {} : { testID })}
      >
        <Text style={estilos.texto}>{formatDayBr(valor)}</Text>
      </Pressable>
      {erro !== undefined && (
        <Text accessibilityLiveRegion="polite" style={estilos.erro}>
          {erro}
        </Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: { gap: 4 },
  rotulo: { color: cores.texto, fontSize: 14, fontWeight: "500" },
  entrada: {
    minHeight: 48,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: cores.painel,
  },
  comErro: { borderColor: cores.erro },
  texto: { color: cores.texto, fontSize: 16 },
  erro: { color: cores.erro, fontSize: 14 },
});
