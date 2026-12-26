import { formatNota } from "@gamebug/shared";
import { StyleSheet, Text } from "react-native";
import { t } from "@/i18n/pt-BR";
import { cores } from "./theme";

/** Estrelas da nota (cheia, meia a partir de ,5, vazia) e o número ao lado. */
export function Stars({ nota }: { nota: number | null }) {
  if (nota === null) return <Text style={estilos.fraco}>{t.catalogo.semAvaliacoes}</Text>;
  const cheias = Math.floor(nota);
  const meia = nota - cheias >= 0.5 ? 1 : 0;
  return (
    <Text accessibilityLabel={t.catalogo.notaDe(formatNota(nota))} style={estilos.numero}>
      <Text style={estilos.cheia}>{"★".repeat(cheias) + "⯪".repeat(meia)}</Text>
      <Text style={estilos.vazia}>{"★".repeat(5 - cheias - meia)}</Text>
      {` ${formatNota(nota)}`}
    </Text>
  );
}

const estilos = StyleSheet.create({
  fraco: { color: cores.textoFraco, fontSize: 14 },
  numero: { color: cores.texto, fontSize: 14 },
  cheia: { color: "#fbbf24" },
  vazia: { color: "#475569" },
});
