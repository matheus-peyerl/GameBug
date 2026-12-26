import { formatBRL } from "@gamebug/shared";
import { StyleSheet, Text } from "react-native";
import { cores } from "./theme";

interface Props {
  readonly preco: number;
  readonly promocional: number | null;
  readonly emPromocao: boolean;
}

/** Preço vigente; em promoção, o original riscado ao lado. */
export function Price({ preco, promocional, emPromocao }: Props) {
  if (!emPromocao || promocional === null) return <Text style={estilos.vigente}>{formatBRL(preco)}</Text>;
  return (
    <Text style={estilos.vigente}>
      {formatBRL(promocional)} <Text style={estilos.original}>{formatBRL(preco)}</Text>
    </Text>
  );
}

const estilos = StyleSheet.create({
  vigente: { color: cores.titulo, fontSize: 16, fontWeight: "600" },
  original: { color: cores.textoFraco, fontSize: 13, fontWeight: "400", textDecorationLine: "line-through" },
});
