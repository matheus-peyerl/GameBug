import { memo } from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";
import { SvgXml } from "react-native-svg";
import CAPAS from "@/catalog/capas.json";
import { t } from "@/i18n/pt-BR";
import { cores } from "./theme";

interface Props {
  readonly slug: string;
  readonly nome: string;
  /** 0 é a capa; 1 a 3, as imagens da galeria. */
  readonly variante?: 0 | 1 | 2 | 3;
  readonly style?: StyleProp<ViewStyle>;
}

/** Capa ou imagem da galeria: a mesma arte do site, que vai pronta dentro do app. */
export const GameCover = memo(function GameCover({ slug, nome, variante = 0, style }: Props) {
  const xml = (CAPAS as Record<string, string[]>)[slug]?.[variante];
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        variante === 0 ? `${t.catalogo.capaDe} ${nome}` : t.catalogo.imagemDe(variante, nome)
      }
      style={[
        { aspectRatio: 3 / 4, backgroundColor: cores.borda, overflow: "hidden", borderRadius: 8 },
        style,
      ]}
    >
      {xml !== undefined && <SvgXml xml={xml} width="100%" height="100%" />}
    </View>
  );
});
