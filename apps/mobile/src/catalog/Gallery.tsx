import { useEffect, useRef, useState } from "react";
import { ScrollView, type ScrollViewInstance, StyleSheet, View } from "react-native";
import { t } from "@/i18n/pt-BR";
import { Button } from "@/ui/Button";
import { GameCover } from "@/ui/GameCover";
import { Texto } from "@/ui/Texto";

const IMAGENS = [0, 1, 2, 3] as const;

/** A capa e 3 imagens, uma por vez: desliza para os lados ou anda pelos botões. */
export function Gallery({ slug, nome }: { slug: string; nome: string }) {
  const rolagem = useRef<ScrollViewInstance>(null);
  const [largura, setLargura] = useState(0);
  const [atual, setAtual] = useState(0);

  const irPara = (i: number) => {
    setAtual(i);
    rolagem.current?.scrollTo({ x: i * largura, animated: true });
  };
  // Girar o aparelho muda a largura: a mesma imagem continua na tela.
  const visivel = useRef(atual);
  visivel.current = atual;
  useEffect(() => {
    rolagem.current?.scrollTo({ x: visivel.current * largura, animated: false });
  }, [largura]);

  return (
    <View style={estilos.galeria}>
      <ScrollView
        ref={rolagem}
        horizontal
        pagingEnabled
        nestedScrollEnabled
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={t.detalhe.galeria(nome)}
        onLayout={(e) => setLargura(e.nativeEvent.layout.width)}
        onMomentumScrollEnd={(e) => {
          if (largura > 0) setAtual(Math.round(e.nativeEvent.contentOffset.x / largura));
        }}
      >
        {IMAGENS.map((v) => (
          <View key={v} style={[estilos.pagina, { width: largura }]}>
            <GameCover slug={slug} nome={nome} variante={v} style={estilos.imagem} />
          </View>
        ))}
      </ScrollView>
      <View style={estilos.controles}>
        <Button
          tipo="link"
          rotulo={t.detalhe.anterior}
          desativado={atual === 0}
          onPress={() => irPara(atual - 1)}
        />
        <Texto fraco>{t.detalhe.posicao(atual + 1, IMAGENS.length)}</Texto>
        <Button
          tipo="link"
          rotulo={t.detalhe.proxima}
          desativado={atual === IMAGENS.length - 1}
          onPress={() => irPara(atual + 1)}
        />
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  galeria: { gap: 8 },
  pagina: { alignItems: "center" },
  imagem: { width: 240 },
  controles: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
