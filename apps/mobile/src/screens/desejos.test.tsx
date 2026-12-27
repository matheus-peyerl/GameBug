import type { WishlistItem } from "@gamebug/shared";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import { mockApi, pendente, problema, type Rota, semRede } from "../../test/api";
import { abrir, carrinho, limpar, LOGIN, ok } from "../../test/app";
import { item } from "../../test/compra";
import { desejo, desejos } from "../../test/desejos";
import { DETALHE } from "../../test/jogos";
import { puxar } from "../../test/tela";
import { VARIANTES } from "../presentation/ids";

beforeEach(async () => {
  jest.clearAllMocks();
  await limpar();
});

const ALTURA = 100;
async function abrirLista(lista: WishlistItem[], rotas: Record<string, Rota> = {}, variantes: string[] = []) {
  const api = mockApi({ ...LOGIN, "GET /wishlist": ok(lista), ...rotas });
  await abrir("/lista-de-desejos", { logado: true, variantes });
  if (lista.length === 0) return api;
  await screen.findByRole("link", { name: lista[0]!.nome });
  // O aparelho mede as linhas; aqui, todas têm a mesma altura.
  for (const [i, l] of screen.container.queryAll((e) => e.props.role === "listitem").entries()) {
    await fireEvent(l, "layout", {
      nativeEvent: { layout: { x: 0, y: i * ALTURA, width: 300, height: ALTURA } },
    });
  }
  return api;
}
const nomes = () => screen.getAllByRole("link").map((l) => l.props.accessibilityLabel as string);
async function arrastar(id: number, dy: number) {
  await act(() => {
    fireGestureHandler(getByGestureTestId(`arrastar-${id}`), [
      { state: State.BEGAN, translationY: 0, absoluteY: 400 },
      { state: State.ACTIVE, translationY: dy / 2, absoluteY: 400 },
      { state: State.ACTIVE, translationY: dy, absoluteY: 400 },
      { state: State.END, translationY: dy, absoluteY: 400 },
    ]);
  });
}
const ordens = (api: ReturnType<typeof mockApi>) =>
  api.de("PUT /wishlist/order").map((p) => (p.body as { jogo_ids: number[] }).jogo_ids);

describe("lista de desejos", () => {
  test("posição, preço, promoção e data; o nome abre o jogo", async () => {
    await abrirLista([
      desejo(1, { preco: 49.9, preco_original: 99.9, em_promocao: true }),
      desejo(2, { posicao: 2 }),
    ]);
    expect(screen.getByText("Em promoção")).toBeOnTheScreen();
    expect(screen.getByText(/^R\$\s49,90/)).toHaveTextContent(/99,90/);
    expect(screen.getAllByText("Adicionado em 08/01/2026")).toHaveLength(2);
    expect(screen.getByText("2")).toBeOnTheScreen();
  });

  test("vazia leva aos jogos; falha oferece tentar de novo", async () => {
    let r: Rota = problema(500, "x");
    await abrirLista([], { "GET /wishlist": () => r as never });
    expect(await screen.findByText("Não foi possível carregar a lista de desejos.")).toBeOnTheScreen();
    r = ok([]);
    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Sua lista de desejos está vazia.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Ver jogos" })).toBeOnTheScreen();
  });

  test("adicionar ao carrinho; jogo que já está nele não entra de novo", async () => {
    const api = await abrirLista(desejos(1, 2), {
      "GET /cart": ok(carrinho([item(2, "Jogo 2")])),
      "POST /cart/items": { status: 201, body: carrinho([item(1, "Jogo 1"), item(2, "Jogo 2")]) },
    });
    await waitFor(() => expect(screen.getByRole("button", { name: "Jogo 2: No carrinho" })).toBeDisabled());
    await fireEvent.press(screen.getByRole("button", { name: "Adicionar Jogo 1 ao carrinho" }));
    expect(await screen.findByRole("button", { name: "Jogo 1: No carrinho" })).toBeDisabled();
    expect(api.de("POST /cart/items").map((p) => p.body)).toEqual([{ jogo_id: 1 }]);
  });

  test("remover tira da lista; sem resposta, relê antes de a pessoa repetir", async () => {
    let lista = desejos(1, 2, 3);
    let falha = false;
    const remover = (id: number) => () => {
      lista = lista.filter((x) => x.jogo_id !== id);
      return falha ? semRede() : { status: 204 };
    };
    await abrirLista(lista, {
      "GET /wishlist": () => ok(lista),
      "DELETE /wishlist/1": remover(1),
      "DELETE /wishlist/2": remover(2),
    });
    await fireEvent.press(screen.getByRole("button", { name: "Remover Jogo 1 da lista de desejos" }));
    await waitFor(() => expect(nomes()).toEqual(["Jogo 2", "Jogo 3"]));
    falha = true;
    await fireEvent.press(screen.getByRole("button", { name: "Remover Jogo 2 da lista de desejos" }));
    expect(await screen.findByText(/^Não foi possível falar com o servidor/)).toBeOnTheScreen();
    await waitFor(() => expect(nomes()).toEqual(["Jogo 3"]));
  });
});

describe("reordenar", () => {
  test("arrastar o primeiro para o fim grava a ordem nova", async () => {
    const api = await abrirLista(desejos(1, 2, 3), { "PUT /wishlist/order": ok(desejos(2, 3, 1)) });
    await arrastar(1, 2 * ALTURA + 10);
    await waitFor(() => expect(nomes()).toEqual(["Jogo 2", "Jogo 3", "Jogo 1"]));
    await waitFor(() => expect(ordens(api)).toEqual([[2, 3, 1]]));
  });

  test("solto onde estava não grava nada", async () => {
    const api = await abrirLista(desejos(1, 2, 3));
    await arrastar(2, 20);
    expect(ordens(api)).toEqual([]);
    expect(nomes()).toEqual(["Jogo 1", "Jogo 2", "Jogo 3"]);
  });

  test("as ações do leitor de tela movem uma posição", async () => {
    const api = await abrirLista(desejos(1, 2, 3), { "PUT /wishlist/order": ok(desejos(2, 1, 3)) });
    const alca = (n: number) => screen.getByLabelText(`Arrastar Jogo ${n}`);
    const acoes = (n: number) =>
      (alca(n).props.accessibilityActions as { label: string }[]).map((a) => a.label);
    expect([acoes(1), acoes(2), acoes(3)]).toEqual([
      ["Mover para baixo"],
      ["Mover para cima", "Mover para baixo"],
      ["Mover para cima"],
    ]);
    await fireEvent(alca(1), "accessibilityAction", { nativeEvent: { actionName: "baixo" } });
    await waitFor(() => expect(nomes()).toEqual(["Jogo 2", "Jogo 1", "Jogo 3"]));
    expect(ordens(api)).toEqual([[2, 1, 3]]);
  });

  test("a gravação falhou: volta à ordem do servidor e avisa", async () => {
    await abrirLista(desejos(1, 2, 3), { "PUT /wishlist/order": problema(500, "Erro interno.") });
    await arrastar(1, 2 * ALTURA + 10);
    expect(await screen.findByText("Erro interno.")).toBeOnTheScreen();
    await waitFor(() => expect(nomes()).toEqual(["Jogo 1", "Jogo 2", "Jogo 3"]));
  });

  test("dois arrastes seguidos: um pedido por vez, e a falha do primeiro não desfaz o segundo", async () => {
    const lenta = pendente(problema(500, "Erro interno."));
    let n = 0;
    const api = await abrirLista(desejos(1, 2, 3), {
      "PUT /wishlist/order": () => (n++ === 0 ? lenta.rota() : ok(desejos(3, 2, 1))),
    });
    await arrastar(1, 2 * ALTURA + 10);
    await waitFor(() => expect(nomes()).toEqual(["Jogo 2", "Jogo 3", "Jogo 1"]));
    await fireEvent(screen.getByLabelText("Arrastar Jogo 3"), "accessibilityAction", {
      nativeEvent: { actionName: "cima" },
    });
    await waitFor(() => expect(nomes()).toEqual(["Jogo 3", "Jogo 2", "Jogo 1"]));
    expect(ordens(api)).toHaveLength(1);
    await act(() => lenta.responder());
    await waitFor(() =>
      expect(ordens(api)).toEqual([
        [2, 3, 1],
        [3, 2, 1],
      ]),
    );
    expect(screen.queryByText("Erro interno.")).toBeNull();
    expect(nomes()).toEqual(["Jogo 3", "Jogo 2", "Jogo 1"]);
  });

  test("arrastar com uma remoção em andamento: a ordem sai depois, sem o jogo removido", async () => {
    const remocao = pendente({ status: 204 });
    const api = await abrirLista(desejos(1, 2, 3), {
      "DELETE /wishlist/3": remocao.rota,
      "PUT /wishlist/order": ok(desejos(2, 1)),
    });
    await fireEvent.press(screen.getByRole("button", { name: "Remover Jogo 3 da lista de desejos" }));
    await arrastar(1, ALTURA + 10);
    expect(ordens(api)).toEqual([]);
    await act(() => remocao.responder());
    await waitFor(() => expect(ordens(api)).toEqual([[2, 1]]));
    await waitFor(() => expect(nomes()).toEqual(["Jogo 2", "Jogo 1"]));
  });

  test("jogo removido e posto de novo entra na ordem", async () => {
    const api = await abrirLista(desejos(1, 2, 3), {
      "DELETE /wishlist/3": { status: 204 },
      "PUT /wishlist/order": ok(desejos(2, 1, 3)),
    });
    await fireEvent.press(screen.getByRole("button", { name: "Remover Jogo 3 da lista de desejos" }));
    await waitFor(() => expect(nomes()).toEqual(["Jogo 1", "Jogo 2"]));
    await puxar();
    await waitFor(() => expect(nomes()).toHaveLength(3));
    await arrastar(1, ALTURA + 10);
    await waitFor(() => expect(ordens(api)).toEqual([[2, 1, 3]]));
  });

  test("arraste cancelado pelo Android não muda a ordem", async () => {
    const api = await abrirLista(desejos(1, 2, 3), { "PUT /wishlist/order": ok(desejos(2, 1, 3)) });
    await act(() => {
      fireGestureHandler(getByGestureTestId("arrastar-1"), [
        { state: State.BEGAN, translationY: 0, absoluteY: 400 },
        { state: State.ACTIVE, translationY: 2 * ALTURA, absoluteY: 400 },
        { state: State.CANCELLED, translationY: 2 * ALTURA, absoluteY: 400 },
      ]);
    });
    expect(nomes()).toEqual(["Jogo 1", "Jogo 2", "Jogo 3"]);
    expect(ordens(api)).toEqual([]);
  });

  test("variação `soltar`: fica uma posição acima; no topo, fica certo", async () => {
    const api = await abrirLista(desejos(1, 2, 3), { "PUT /wishlist/order": ok(desejos(2, 1, 3)) }, [
      VARIANTES.soltar,
    ]);
    await arrastar(1, 2 * ALTURA + 10);
    await waitFor(() => expect(nomes()).toEqual(["Jogo 2", "Jogo 1", "Jogo 3"]));
    await arrastar(3, -3 * ALTURA);
    await waitFor(() =>
      expect(ordens(api)).toEqual([
        [2, 1, 3],
        [3, 2, 1],
      ]),
    );
  });
});

describe("no detalhe do jogo", () => {
  async function abrirJogo(naLista: boolean, rotas: Record<string, Rota>) {
    const api = mockApi({
      ...LOGIN,
      [`GET /games/${DETALHE.slug}`]: ok({ ...DETALHE, na_lista_desejos: naLista }),
      [`GET /games/${DETALHE.slug}/reviews?pagina=1`]: ok({
        itens: [],
        pagina: 1,
        tamanho: 5,
        total: 0,
        total_paginas: 0,
      }),
      ...rotas,
    });
    await abrir(`/jogo/${DETALHE.slug}`, { logado: true });
    return api;
  }

  test("põe e tira", async () => {
    const api = await abrirJogo(false, {
      "POST /wishlist": { status: 201, body: desejo(3) },
      "DELETE /wishlist/3": { status: 204 },
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Adicionar à lista de desejos" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Na sua lista de desejos" }));
    expect(await screen.findByRole("button", { name: "Adicionar à lista de desejos" })).toBeOnTheScreen();
    expect(api.de("POST /wishlist").map((p) => p.body)).toEqual([{ jogo_id: 3 }]);
  });

  test("recusado: mostra o motivo", async () => {
    await abrirJogo(false, { "POST /wishlist": problema(409, "Você já tem este jogo.") });
    await fireEvent.press(await screen.findByRole("button", { name: "Adicionar à lista de desejos" }));
    expect(await screen.findByText("Você já tem este jogo.")).toBeOnTheScreen();
  });
});
