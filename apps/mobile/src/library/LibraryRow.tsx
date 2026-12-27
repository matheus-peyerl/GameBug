import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { t } from "@/i18n/pt-BR";
import { Button } from "@/ui/Button";
import { GameCover } from "@/ui/GameCover";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";

interface Props {
  readonly slug: string;
  readonly nome: string;
  /** Status e datas, uma por linha. */
  readonly linhas?: readonly string[];
  readonly podeJogar: boolean;
  /** Outras ações da linha. */
  readonly children?: ReactNode;
}

/** Um jogo da biblioteca: a capa e o nome abrem o detalhe; "Jogar", a tela do jogo. */
export function LibraryRow({ slug, nome, linhas = [], podeJogar, children }: Props) {
  return (
    <View style={estilos.linha}>
      <View style={estilos.topo}>
        <View importantForAccessibility="no-hide-descendants">
          <GameCover slug={slug} nome={nome} style={estilos.capa} />
        </View>
        <View style={estilos.dados}>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={nome}
            onPress={() => router.push(`/jogo/${encodeURIComponent(slug)}`)}
            style={estilos.link}
          >
            <Text style={estilos.nome}>{nome}</Text>
          </Pressable>
          {linhas.map((l) => (
            <Texto key={l} fraco>
              {l}
            </Texto>
          ))}
        </View>
      </View>
      <Button
        rotulo={t.biblioteca.jogar}
        nomeAcessivel={`${t.biblioteca.jogar} ${nome}`}
        desativado={!podeJogar}
        onPress={() => router.push(`/jogar/${encodeURIComponent(slug)}`)}
      />
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  linha: { gap: espaco.p, padding: espaco.m, borderWidth: 1, borderColor: cores.borda, borderRadius: 8 },
  topo: { flexDirection: "row", gap: espaco.m },
  capa: { width: 64 },
  dados: { flex: 1, gap: 4 },
  link: { minHeight: 48, justifyContent: "center" },
  nome: { color: cores.titulo, fontSize: 16, fontWeight: "600" },
});
