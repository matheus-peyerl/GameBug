import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { t } from "@/i18n/pt-BR";
import { Button } from "@/ui/Button";
import { GameCover } from "@/ui/GameCover";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";

const META = 10;
const dois = (n: number) => String(n).padStart(2, "0");

/** Uma partida do minijogo: 1 ponto por toque, vence aos 10. O tempo conta desde a abertura. */
export function Match({ slug, nome }: { slug: string; nome: string }) {
  const [pontos, setPontos] = useState(0);
  const [pausado, setPausado] = useState(false);
  const [segundos, setSegundos] = useState(0);
  useEffect(() => {
    const inicio = Date.now();
    const id = setInterval(() => setSegundos(Math.floor((Date.now() - inicio) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const m = t.jogar.minigame;
  const venceu = pontos >= META;
  return (
    <>
      <Texto>{t.jogar.jogandoAgora}</Texto>
      <Texto>{t.jogar.tempo(`${dois(Math.floor(segundos / 60))}:${dois(segundos % 60)}`)}</Texto>
      <View style={estilos.quadro}>
        <GameCover slug={slug} nome={nome} style={estilos.capa} />
        <Texto>{m.pontos(pontos)}</Texto>
        {venceu && <Texto>{m.venceu}</Texto>}
        <Button
          rotulo={m.pontuar}
          desativado={venceu}
          onPress={() => {
            if (!pausado) setPontos((n) => Math.min(n + 1, META));
          }}
        />
        <Button tipo="link" rotulo={pausado ? m.continuar : m.pausar} onPress={() => setPausado((v) => !v)} />
      </View>
      <Texto>{t.jogar.pontuacao(pontos)}</Texto>
    </>
  );
}

const estilos = StyleSheet.create({
  quadro: {
    gap: espaco.p,
    padding: espaco.m,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
    backgroundColor: cores.painel,
  },
  capa: { width: 96, alignSelf: "center" },
});
