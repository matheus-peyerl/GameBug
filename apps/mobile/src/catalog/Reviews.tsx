import type { Review, ReviewsPage } from "@gamebug/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { formatCalendarDay } from "@/lib/dates";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";
import { gamePath } from "./api";
import { ReviewForm } from "./ReviewForm";

/** Avaliações do jogo, 5 por vez, e o formulário. `aoEnviar` relê a nota do jogo. */
export function Reviews({ slug, aoEnviar }: { slug: string; aoEnviar: () => void }) {
  const { api } = useAuth();
  const q = useInfiniteQuery({
    queryKey: ["avaliacoes", slug],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.get<ReviewsPage>(`${gamePath(slug)}/reviews?pagina=${pageParam}`),
    getNextPageParam: (p) => (p.pagina < p.total_paginas ? p.pagina + 1 : undefined),
  });
  const itens = q.data?.pages.flatMap((p) => p.itens);
  return (
    <View style={estilos.secao}>
      <Text accessibilityRole="header" style={estilos.titulo}>
        {t.avaliacoes.titulo}
      </Text>
      <ReviewForm
        slug={slug}
        aoEnviar={() => {
          void q.refetch();
          aoEnviar();
        }}
      />
      {itens?.length === 0 && <Texto fraco>{t.avaliacoes.nenhuma}</Texto>}
      {/* A lista aparece como o servidor mandou, repetição inclusive: por isso o índice na chave. */}
      {itens?.map((r, i) => (
        <Item key={`${r.id}-${i}`} avaliacao={r} />
      ))}
      {(q.isPending || q.isFetchingNextPage) && (
        <View style={estilos.secao}>
          <Texto fraco>{t.avaliacoes.carregando}</Texto>
          <View style={estilos.vulto} />
          <View style={estilos.vulto} />
        </View>
      )}
      {q.isError && !q.isFetching && (
        <>
          <Notice tipo="erro" texto={t.avaliacoes.erro} />
          <Button
            rotulo={t.avaliacoes.tentarNovamente}
            onPress={() => void (q.isFetchNextPageError ? q.fetchNextPage() : q.refetch())}
          />
        </>
      )}
      {q.hasNextPage && !q.isFetchingNextPage && !q.isError && (
        <Button rotulo={t.avaliacoes.verMais} onPress={() => void q.fetchNextPage()} />
      )}
    </View>
  );
}

function Item({ avaliacao: r }: { avaliacao: Review }) {
  return (
    <View style={estilos.item}>
      <Text style={estilos.autor}>{r.autor}</Text>
      {r.da_sessao && <Texto fraco>{t.avaliacoes.suaAvaliacao}</Texto>}
      <Text accessibilityLabel={t.avaliacoes.notaDe(r.nota)} style={estilos.estrelas}>
        {"★".repeat(r.nota) + "☆".repeat(5 - r.nota)}
      </Text>
      <Texto>{r.comentario}</Texto>
      <Texto fraco>{formatCalendarDay(r.data)}</Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  secao: { gap: espaco.m },
  titulo: { color: cores.titulo, fontSize: 20, fontWeight: "700" },
  item: { gap: 4, padding: espaco.m, borderWidth: 1, borderColor: cores.borda, borderRadius: 8 },
  autor: { color: cores.titulo, fontSize: 16, fontWeight: "600" },
  estrelas: { color: "#fbbf24", fontSize: 14 },
  vulto: { height: 72, borderRadius: 8, backgroundColor: cores.borda, opacity: 0.5 },
});
