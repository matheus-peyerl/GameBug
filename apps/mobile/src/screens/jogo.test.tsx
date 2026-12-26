import type { Review, ReviewsPage } from "@gamebug/shared";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { mockApi, problema, type Rota } from "../../test/api";
import { abrir, limpar, LOGIN, ok } from "../../test/app";
import { TRES, UM } from "../../test/compra";
import { CATALOGO, DETALHE, pagina } from "../../test/jogos";

beforeEach(limpar);

const avaliacao = (id: string, extra: Partial<Review> = {}): Review => ({
  id,
  autor: "Bia",
  nota: 4,
  comentario: `Comentário ${id}`,
  data: "2025-12-01T00:00:00.000Z",
  da_sessao: false,
  ...extra,
});
const avaliacoes = (itens: Review[], pagina = 1, total_paginas = 1): ReviewsPage => ({
  itens,
  pagina,
  tamanho: 5,
  total: itens.length,
  total_paginas,
});
const SLUG = "vale-dos-ecos";

async function abrirJogo(rotas: Record<string, Rota> = {}) {
  const api = mockApi({
    ...LOGIN,
    [`GET /games/${SLUG}`]: ok(DETALHE),
    [`GET /games/${SLUG}/reviews?pagina=1`]: ok(avaliacoes([avaliacao("r1")], 1, 2)),
    [`GET /games/${SLUG}/reviews?pagina=2`]: ok(avaliacoes([avaliacao("r2")], 2, 2)),
    ...rotas,
  });
  await abrir(`/jogo/${SLUG}`, { logado: true });
  return api;
}
/** O botão só habilita quando o carrinho chega. */
const comprar = () =>
  waitFor(() => {
    const botao = screen.getByRole("button", { name: "Comprar" });
    expect(botao).toBeEnabled();
    return botao;
  });

describe("detalhe do jogo", () => {
  test("mostra os dados do jogo, e Alugar fica para depois", async () => {
    await abrirJogo();
    expect(await screen.findByRole("header", { name: "Vale dos Ecos" })).toBeOnTheScreen();
    for (const texto of [
      "Ação",
      "PC",
      "Livre",
      "10/03/2025",
      "Um vale que repete tudo.",
      "Incluso no plano Premium",
      "R$ 14,90",
    ])
      expect(screen.getByText(texto)).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Alugar" })).toBeDisabled();
    expect(screen.getByText("Em breve")).toBeOnTheScreen();
  });

  test("promoção: preço original e os dias que faltam, no relógio da sessão", async () => {
    await abrirJogo({
      [`GET /games/${SLUG}`]: ok({
        ...DETALHE,
        em_promocao: true,
        preco_promocional: 39.9,
        promocao_termina_em: "2026-01-12T13:00:00.000Z",
      }),
    });
    expect(await screen.findByText(/^R\$ 39,90 R\$ 79,90$/)).toBeOnTheScreen();
    expect(screen.getByText("Promoção termina em 3 dias")).toBeOnTheScreen();
  });

  test("galeria: deslizar e os botões mudam a imagem, sem passar das pontas", async () => {
    await abrirJogo();
    expect(await screen.findByText("Imagem 1 de 4")).toBeOnTheScreen();
    const galeria = screen.getByLabelText("Galeria de Vale dos Ecos");
    await fireEvent(galeria, "layout", { nativeEvent: { layout: { width: 300, height: 400, x: 0, y: 0 } } });
    await fireEvent(galeria, "momentumScrollEnd", { nativeEvent: { contentOffset: { x: 600, y: 0 } } });
    expect(screen.getByText("Imagem 3 de 4")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Próxima imagem" }));
    expect(screen.getByText("Imagem 4 de 4")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Próxima imagem" })).toBeDisabled();
    await fireEvent.press(screen.getByRole("button", { name: "Imagem anterior" }));
    expect(screen.getByText("Imagem 3 de 4")).toBeOnTheScreen();
  });

  test("Comprar põe no carrinho e avisa; o botão vira No carrinho", async () => {
    const api = await abrirJogo({ "POST /cart/items": { status: 201, body: UM } });
    await fireEvent.press(await comprar());
    expect(await screen.findByText("Adicionado ao carrinho")).toBeOnTheScreen();
    expect(api.de("POST /cart/items")[0]?.body).toEqual({ jogo_id: 3 });
    expect(screen.getByRole("button", { name: "No carrinho" })).toBeDisabled();
    await fireEvent.press(screen.getByRole("button", { name: "Ver carrinho" }));
    await waitFor(() => expect(screen).toHavePathname("/carrinho"));
  });

  test("depois de Ver carrinho, não sobra o detalhe embaixo: Voltar vai ao Início e dali sai", async () => {
    await abrirJogo({
      ...CATALOGO,
      "GET /games?pagina=1": ok({ ...pagina(1), itens: [DETALHE] }),
      "GET /cart": ok(UM),
    });
    await act(() => router.replace("/jogos"));
    await fireEvent.press(await screen.findByRole("link", { name: /^Vale dos Ecos,/ }));
    await fireEvent.press(await screen.findByRole("button", { name: "Ver carrinho" }));
    await waitFor(() => expect(screen).toHavePathname("/carrinho"));
    await act(() => router.back());
    await waitFor(() => expect(screen).toHavePathname("/inicio"));
    expect(router.canGoBack()).toBe(false);
  });

  test("já no carrinho, na biblioteca ou na assinatura", async () => {
    await abrirJogo({ "GET /cart": ok(TRES) });
    expect(await screen.findByRole("button", { name: "No carrinho" })).toBeDisabled();
  });

  test("na biblioteca e incluso na assinatura", async () => {
    await abrirJogo({
      [`GET /games/${SLUG}`]: ok({ ...DETALHE, na_biblioteca: true, incluso_na_assinatura: true }),
    });
    expect(await screen.findByRole("button", { name: "Na sua biblioteca" })).toBeDisabled();
    expect(screen.getByText("Incluso na sua assinatura")).toBeOnTheScreen();
  });

  test("409 ao comprar mostra a mensagem do servidor", async () => {
    await abrirJogo({ "POST /cart/items": problema(409, "O carrinho aceita no máximo 10 jogos.") });
    await fireEvent.press(await comprar());
    expect(await screen.findByText("O carrinho aceita no máximo 10 jogos.")).toBeOnTheScreen();
  });

  test("jogo inexistente leva de volta à lista", async () => {
    await abrirJogo({ [`GET /games/${SLUG}`]: problema(404, "Jogo não encontrado.") });
    expect(await screen.findByText("Jogo não encontrado.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Ver todos os jogos" })).toBeOnTheScreen();
  });
});

describe("avaliações", () => {
  test("ver mais traz a página seguinte", async () => {
    await abrirJogo();
    expect(await screen.findByText("Comentário r1")).toBeOnTheScreen();
    await fireEvent.press(await screen.findByRole("button", { name: "Ver mais avaliações" }));
    expect(await screen.findByText("Comentário r2")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ver mais avaliações" })).toBeNull();
  });

  test("uma avaliação que o servidor repete aparece como veio", async () => {
    await abrirJogo({
      [`GET /games/${SLUG}/reviews?pagina=1`]: ok(avaliacoes([avaliacao("r1"), avaliacao("r1")])),
    });
    expect(await screen.findAllByText("Comentário r1")).toHaveLength(2);
  });

  test("enviar: valida, conta sem os espaços das pontas e relê a lista e a nota", async () => {
    let enviada = false;
    const api = await abrirJogo({
      [`GET /games/${SLUG}`]: () => ok({ ...DETALHE, nota: enviada ? 4.8 : 4.5 }),
      [`GET /games/${SLUG}/reviews?pagina=1`]: () =>
        ok(avaliacoes(enviada ? [avaliacao("minha", { da_sessao: true })] : [avaliacao("r1")])),
      [`POST /games/${SLUG}/reviews`]: () => {
        enviada = true;
        return { status: 201, body: avaliacao("minha") };
      },
    });
    const enviar = await screen.findByRole("button", { name: "Enviar avaliação" });
    await fireEvent.press(enviar);
    expect(await screen.findByText("Escolha uma nota de 1 a 5.")).toBeOnTheScreen();
    expect(screen.getByText("O comentário não pode ficar vazio.")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("radio", { name: "5 estrelas" }));
    await fireEvent.changeText(screen.getByLabelText("Comentário"), "  Ótimo  ");
    expect(screen.getByText("5/500")).toBeOnTheScreen();
    await fireEvent.press(enviar);
    expect(await screen.findByText("Avaliação enviada.")).toBeOnTheScreen();
    expect(api.de(`POST /games/${SLUG}/reviews`)[0]?.body).toEqual({ nota: 5, comentario: "Ótimo" });
    expect(await screen.findByText("Comentário minha")).toBeOnTheScreen();
    expect(await screen.findByLabelText("Nota 4,8 de 5")).toBeOnTheScreen();
  });

  test("409 de quem já avaliou", async () => {
    await abrirJogo({ [`POST /games/${SLUG}/reviews`]: problema(409, "Você já avaliou este jogo.") });
    await fireEvent.press(await screen.findByRole("radio", { name: "1 estrela" }));
    await fireEvent.changeText(screen.getByLabelText("Comentário"), "Ruim");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar avaliação" }));
    expect(await screen.findByText("Você já avaliou este jogo.")).toBeOnTheScreen();
  });
});
