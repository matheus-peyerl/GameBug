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

/** Ao meio-dia UTC: longe da virada do dia. O calendário também abre em UTC, e o fuso do aparelho não entra. */
const meioDia = (dia: string) => new Date(`${dia}T12:00:00.000Z`);

/** Campo de data que abre o calendário do Android. Não aceita digitação. */
export function DateField({ rotulo, valor, min, max, onChange, erro, desativado = false, testID }: Props) {
  const abrir = () =>
    DateTimePickerAndroid.open({
      mode: "date",
      value: meioDia(valor),
      minimumDate: meioDia(min),
      maximumDate: meioDia(max),
      timeZoneName: "UTC",
      positiveButton: { label: t.calendario.ok },
      negativeButton: { label: t.calendario.cancelar },
      onValueChange: (_, data) => onChange(data.toISOString().slice(0, 10)),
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
