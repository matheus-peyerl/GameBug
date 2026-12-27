import { formatNota } from "@gamebug/shared";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { t } from "@/i18n/pt-BR";
import { cores } from "./theme";

const LADO = 16;
const INTEIRA = "M12 1.8l3.15 6.4 7.05 1.02-5.1 4.97 1.2 7.02L12 17.9l-6.3 3.31 1.2-7.02-5.1-4.97 7.05-1.02z";
const METADE = "M12 1.8V17.9l-6.3 3.31 1.2-7.02-5.1-4.97 7.05-1.02z";

/** Estrelas da nota (cheia, meia a partir de ,5, vazia) e o número ao lado. */
export function Stars({ nota }: { nota: number | null }) {
  if (nota === null) return <Text style={estilos.fraco}>{t.catalogo.semAvaliacoes}</Text>;
  const cheias = Math.floor(nota);
  const meia = nota - cheias >= 0.5;
  return (
    <View accessible accessibilityLabel={t.catalogo.notaDe(formatNota(nota))} style={estilos.linha}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Svg key={i} width={LADO} height={LADO} viewBox="0 0 24 24">
          <Path d={INTEIRA} fill="#475569" />
          {i < cheias && <Path d={INTEIRA} fill="#fbbf24" />}
          {i === cheias && meia && <Path d={METADE} fill="#fbbf24" />}
        </Svg>
      ))}
      <Text style={estilos.numero}>{formatNota(nota)}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  fraco: { color: cores.textoFraco, fontSize: 14 },
  linha: { flexDirection: "row", alignItems: "center" },
  numero: { color: cores.texto, fontSize: 14, marginLeft: 6 },
});
