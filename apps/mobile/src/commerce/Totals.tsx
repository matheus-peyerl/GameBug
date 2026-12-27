import { formatBRL } from "@gamebug/shared";
import { StyleSheet, Text, View } from "react-native";
import { t } from "@/i18n/pt-BR";
import { cores, espaco } from "@/ui/theme";

interface Props {
  readonly subtotal: number;
  /** null quando não há desconto a mostrar. */
  readonly desconto: number | null;
  readonly cupom?: string | null;
  readonly total: number;
  /** Prefixo dos identificadores: `carrinho` → `carrinho-total`. */
  readonly area: string;
}

/** Subtotal, desconto e total, sempre como o servidor mandou. */
export function Totals({ subtotal, desconto, cupom = null, total, area }: Props) {
  return (
    <View style={estilos.quadro}>
      <Linha rotulo={t.carrinho.subtotal} valor={formatBRL(subtotal)} testID={`${area}-subtotal`} />
      {desconto !== null && (
        <Linha
          rotulo={cupom === null ? t.carrinho.desconto : `${t.carrinho.desconto} (${cupom})`}
          valor={`- ${formatBRL(desconto)}`}
          testID={`${area}-desconto`}
        />
      )}
      <Linha forte rotulo={t.carrinho.total} valor={formatBRL(total)} testID={`${area}-total`} />
    </View>
  );
}

export function Linha(p: { rotulo: string; valor: string; testID: string; forte?: boolean }) {
  return (
    <View style={estilos.linha}>
      <Text style={p.forte ? estilos.forte : estilos.rotulo}>{p.rotulo}</Text>
      <Text testID={p.testID} style={p.forte ? estilos.forte : estilos.valor}>
        {p.valor}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  quadro: { gap: 4, padding: espaco.m, borderWidth: 1, borderColor: cores.borda, borderRadius: 8 },
  linha: { flexDirection: "row", justifyContent: "space-between", gap: espaco.m },
  rotulo: { color: cores.textoFraco, fontSize: 14 },
  valor: { color: cores.texto, fontSize: 14 },
  forte: { color: cores.titulo, fontSize: 18, fontWeight: "700" },
});
