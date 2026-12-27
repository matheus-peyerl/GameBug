import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { mockApi, pendente, problema, type Rota } from "../../test/api";
import { abrir, carrinho, limpar, LOGIN, ME, ok } from "../../test/app";
import { FAROL, item, NOITE, TRES, UM, VALE } from "../../test/compra";
import { swipeTarget } from "../commerce/CartRow";
import { VARIANTES } from "../presentation/ids";

beforeEach(limpar);

async function abrirCarrinho(rotas: Record<string, Rota>, variantes: string[] = []) {
  const api = mockApi({ ...LOGIN, ...rotas });
  await abrir("/carrinho", { logado: true, variantes });
  return api;
}
const deslizar = async (slug: string) =>
  fireEvent(await screen.findByTestId(`carrinho-item-${slug}`), "swipeableOpen", "right");
const removidos = (api: ReturnType<typeof mockApi>) =>
  api.pedidos.filter((p) => p.method === "DELETE").map((p) => p.url.split("/").pop());

describe("carrinho", () => {
  test("vazio leva aos jogos", async () => {
    await abrirCarrinho({});
    expect(await screen.findByText("Seu carrinho está vazio")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Ver os jogos" })).toBeOnTheScreen();
  });

  test("os totais são os do servidor, mesmo que a soma não bata", async () => {
    await abrirCarrinho({
      "GET /cart": ok({
        ...TRES,
        cupom: { codigo: "BEMVINDO10", desconto: 10 },
        desconto_cupom: 10,
        total: 1234.56,
      }),
    });
    expect(await screen.findByTestId("carrinho-total")).toHaveTextContent("R$ 1.234,56");
    expect(screen.getByTestId("carrinho-subtotal")).toHaveTextContent("R$ 239,70");
    expect(screen.getByTestId("carrinho-desconto")).toHaveTextContent("- R$ 10,00");
    expect(await screen.findByRole("tab", { name: "Carrinho, 3 itens" })).toBeOnTheScreen();
  });

  test("Remover tira o jogo certo, avisa e atualiza a aba", async () => {
    const api = await abrirCarrinho({
      "GET /cart": ok(TRES),
      "DELETE /cart/items/3": ok(carrinho([NOITE, FAROL])),
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Remover Vale dos Ecos do carrinho" }));
    expect(await screen.findByText("Vale dos Ecos removido do carrinho.")).toBeOnTheScreen();
    expect(removidos(api)).toEqual(["3"]);
    expect(await screen.findByRole("tab", { name: "Carrinho, 2 itens" })).toBeOnTheScreen();
    expect(screen.queryByText("Vale dos Ecos")).toBeNull();
  });

  test("remover o segundo enquanto o primeiro ainda sai: os dois saem, um de cada vez", async () => {
    const primeira = pendente(ok(carrinho([NOITE, FAROL])));
    const api = await abrirCarrinho({
      "GET /cart": ok(TRES),
      "DELETE /cart/items/3": primeira.rota,
      [`DELETE /cart/items/${NOITE.jogo_id}`]: ok(carrinho([FAROL])),
    });
    const remover = (nome: string) =>
      fireEvent.press(screen.getByRole("button", { name: `Remover ${nome} do carrinho` }));
    await screen.findByText("Vale dos Ecos");
    await remover("Vale dos Ecos");
    // O toque repetido no mesmo jogo não vira outro pedido.
    await remover("Vale dos Ecos");
    await remover(NOITE.nome);
    expect(removidos(api)).toEqual(["3"]);
    await act(() => primeira.responder());
    await waitFor(() => expect(screen.queryByText(NOITE.nome)).toBeNull());
    expect(screen.queryByText("Vale dos Ecos")).toBeNull();
    expect(screen.getByText(FAROL.nome)).toBeOnTheScreen();
    expect(removidos(api)).toEqual(["3", String(NOITE.jogo_id)]);
  });

  test("falha numa remoção em fila: o erro fica, e a seguinte ainda sai", async () => {
    const primeira = pendente(problema(404, "Este jogo não está no carrinho."));
    await abrirCarrinho({
      "GET /cart": ok(TRES),
      "DELETE /cart/items/3": primeira.rota,
      [`DELETE /cart/items/${NOITE.jogo_id}`]: ok(carrinho([VALE, FAROL])),
    });
    await deslizar("vale-dos-ecos");
    await fireEvent.press(screen.getByRole("button", { name: `Remover ${NOITE.nome} do carrinho` }));
    await act(() => primeira.responder());
    await waitFor(() => expect(screen.queryByText(NOITE.nome)).toBeNull());
    expect(screen.getByText("Este jogo não está no carrinho.")).toBeOnTheScreen();
  });

  test("deslizar tira o jogo deslizado", async () => {
    const api = await abrirCarrinho({
      "GET /cart": ok(TRES),
      "DELETE /cart/items/3": ok(carrinho([NOITE, FAROL])),
    });
    await deslizar("vale-dos-ecos");
    expect(await screen.findByText("Vale dos Ecos removido do carrinho.")).toBeOnTheScreen();
    expect(removidos(api)).toEqual(["3"]);
  });

  test("o leitor de tela tem a ação Remover, no lugar do gesto", async () => {
    const api = await abrirCarrinho({ "GET /cart": ok(UM), "DELETE /cart/items/3": ok(carrinho([])) });
    await fireEvent(await screen.findByRole("link", { name: "Vale dos Ecos" }), "accessibilityAction", {
      nativeEvent: { actionName: "remover" },
    });
    await waitFor(() => expect(removidos(api)).toEqual(["3"]));
  });

  test("falha ao remover mantém o item e mostra o erro", async () => {
    await abrirCarrinho({
      "GET /cart": ok(UM),
      "DELETE /cart/items/3": problema(404, "Este jogo não está no carrinho."),
    });
    await deslizar("vale-dos-ecos");
    expect(await screen.findByText("Este jogo não está no carrinho.")).toBeOnTheScreen();
    expect(screen.getByText("Vale dos Ecos")).toBeOnTheScreen();
  });

  test("cupom: erro ao lado do campo, aplicar e remover", async () => {
    let recusar = true;
    const comCupom = {
      ...UM,
      cupom: { codigo: "BEMVINDO10", desconto: 7.99 },
      desconto_cupom: 7.99,
      total: 71.91,
    };
    const api = await abrirCarrinho({
      "GET /cart": ok(UM),
      "POST /cart/coupon": () => (recusar ? problema(422, "Cupom inválido.") : ok(comCupom)),
      "DELETE /cart/coupon": ok(UM),
    });
    await fireEvent.changeText(await screen.findByTestId("carrinho-cupom"), " bemvindo10 ");
    await fireEvent.press(screen.getByTestId("carrinho-cupom-aplicar"));
    expect(await screen.findByTestId("carrinho-cupom-erro")).toHaveTextContent("Cupom inválido.");
    recusar = false;
    await fireEvent.press(screen.getByTestId("carrinho-cupom-aplicar"));
    expect(await screen.findByText("Cupom BEMVINDO10")).toBeOnTheScreen();
    // O código vai como foi digitado: quem ignora caixa e espaços é o servidor.
    expect(api.de("POST /cart/coupon")[1]?.body).toEqual({ codigo: " bemvindo10 " });
    await fireEvent.press(screen.getByTestId("carrinho-cupom-remover"));
    await waitFor(() => expect(screen.queryByText("Cupom BEMVINDO10")).toBeNull());
  });

  test("aluguel aparece com o período e as datas", async () => {
    const aluguel = item(5, "Reino de Quartzo", {
      tipo: "aluguel",
      dias: 7,
      inicio: "2026-01-10",
      ultimo_dia: "2026-01-16",
    });
    await abrirCarrinho({ "GET /cart": ok(carrinho([aluguel])) });
    expect(await screen.findByText("Aluguel — 7 dias, de 10/01/2026 a 16/01/2026")).toBeOnTheScreen();
  });

  test("o aviso do cupom que saiu continua na tela depois da releitura", async () => {
    let leituras = 0;
    await abrirCarrinho({
      "GET /cart": () => ok({ ...UM, aviso_cupom: leituras++ === 0 ? "Este cupom expirou." : null }),
    });
    expect(await screen.findByTestId("carrinho-aviso")).toHaveTextContent("Este cupom expirou.");
    await act(async () => {
      await jest.advanceTimersByTimeAsync(500);
    });
    expect(screen.getByTestId("carrinho-aviso")).toHaveTextContent("Este cupom expirou.");
  });
});

describe("variação gesto", () => {
  test("qual jogo sai", () => {
    const itens = [VALE, NOITE, FAROL];
    expect(itens.map((i) => swipeTarget(itens, i.jogo_id, false))).toEqual([3, 20, 12]);
    expect(itens.map((i) => swipeTarget(itens, i.jogo_id, true))).toEqual([20, 12, 20]);
    expect(swipeTarget([VALE], 3, true)).toBe(3);
  });

  test("ligada: deslizar tira o seguinte, e o botão continua certo", async () => {
    const api = await abrirCarrinho(
      {
        "GET /cart": ok(TRES),
        "DELETE /cart/items/20": ok(carrinho([VALE, FAROL])),
        "DELETE /cart/items/3": ok(carrinho([FAROL])),
      },
      [VARIANTES.gesto],
    );
    await screen.findByTestId("carrinho-total");
    await deslizar("vale-dos-ecos");
    await waitFor(() => expect(screen.queryByText("Noite sem Lua")).toBeNull());
    await fireEvent.press(screen.getByRole("button", { name: "Remover Vale dos Ecos do carrinho" }));
    await waitFor(() => expect(removidos(api)).toEqual(["20", "3"]));
  });
});

test("ao trocar de usuário, o carrinho do anterior não aparece, nem com a resposta atrasada", async () => {
  const atrasada = pendente(ok(UM));
  let quem = "a";
  let leituras = 0;
  mockApi({
    ...LOGIN,
    "GET /auth/me": () => ok({ ...ME, sessao: { ...ME.sessao, id: quem } }),
    "GET /cart": () => (quem === "a" ? (leituras++ === 0 ? ok(TRES) : atrasada.rota()) : ok(carrinho([]))),
    "POST /auth/logout": { status: 204 },
  });
  await abrir("/carrinho", { logado: true });
  await screen.findByText("Vale dos Ecos");
  await fireEvent.press(screen.getByRole("tab", { name: "Conta" }));
  await fireEvent.press(await screen.findByTestId("conta-sair"));
  await screen.findByTestId("login-usuario");
  quem = "b";
  await fireEvent.changeText(screen.getByTestId("login-usuario"), "qa_user");
  await fireEvent.changeText(screen.getByTestId("login-senha"), "gamebug123");
  await fireEvent.press(screen.getByTestId("login-entrar"));
  await fireEvent.press(await screen.findByRole("tab", { name: "Carrinho" }));
  await act(() => atrasada.responder());
  expect(await screen.findByText("Seu carrinho está vazio")).toBeOnTheScreen();
  expect(screen.queryByText("Vale dos Ecos")).toBeNull();
});

test("sessão que acaba no meio da pilha: o próximo usuário não volta à tela do anterior", async () => {
  let vale = true;
  mockApi({
    ...LOGIN,
    "GET /cart": () => (vale ? ok(UM) : ok(carrinho([]))),
    "GET /orders": () => (vale ? ok([]) : problema(401, "Sessão expirada.")),
    "POST /auth/refresh": problema(401, "Sessão expirada."),
  });
  await abrir("/conta", { logado: true });
  vale = false;
  await fireEvent.press(await screen.findByTestId("conta-pedidos"));
  await screen.findByText("Sua sessão expirou. Entre novamente.");
  await fireEvent.changeText(screen.getByTestId("login-usuario"), "qa_user");
  await fireEvent.changeText(screen.getByTestId("login-senha"), "gamebug123");
  await fireEvent.press(screen.getByTestId("login-entrar"));
  await waitFor(() => expect(screen).toHavePathname("/inicio"));
  expect(router.canGoBack()).toBe(false);
});

test("a resposta atrasada de uma ação do usuário anterior não avisa o seguinte", async () => {
  const atrasada = pendente(ok(carrinho([])));
  let quem = "a";
  mockApi({
    ...LOGIN,
    "GET /auth/me": () => ok({ ...ME, sessao: { ...ME.sessao, id: quem } }),
    "GET /cart": () => ok(quem === "a" ? UM : carrinho([])),
    "DELETE /cart/items/3": atrasada.rota,
    "POST /auth/logout": { status: 204 },
  });
  await abrir("/carrinho", { logado: true });
  await fireEvent.press(await screen.findByTestId("carrinho-remover-vale-dos-ecos"));
  await fireEvent.press(screen.getByRole("tab", { name: "Conta" }));
  await fireEvent.press(await screen.findByTestId("conta-sair"));
  quem = "b";
  await fireEvent.changeText(await screen.findByTestId("login-usuario"), "qa_user");
  await fireEvent.changeText(screen.getByTestId("login-senha"), "gamebug123");
  await fireEvent.press(screen.getByTestId("login-entrar"));
  await screen.findByText("Olá, qa_user!");
  await act(() => atrasada.responder());
  await act(() => jest.advanceTimersByTimeAsync(500));
  expect(screen.queryByText(/removido do carrinho/)).toBeNull();
});

test("a remoção que esperava na fila não age no carrinho do usuário seguinte", async () => {
  const atrasada = pendente(ok(carrinho([NOITE, FAROL])));
  let quem = "a";
  const api = mockApi({
    ...LOGIN,
    "GET /auth/me": () => ok({ ...ME, sessao: { ...ME.sessao, id: quem } }),
    "GET /cart": ok(TRES),
    "DELETE /cart/items/3": atrasada.rota,
    "POST /auth/logout": { status: 204 },
  });
  await abrir("/carrinho", { logado: true });
  await fireEvent.press(await screen.findByTestId("carrinho-remover-vale-dos-ecos"));
  await fireEvent.press(screen.getByRole("button", { name: `Remover ${NOITE.nome} do carrinho` }));
  await fireEvent.press(screen.getByRole("tab", { name: "Conta" }));
  await fireEvent.press(await screen.findByTestId("conta-sair"));
  quem = "b";
  await fireEvent.changeText(await screen.findByTestId("login-usuario"), "qa_user");
  await fireEvent.changeText(screen.getByTestId("login-senha"), "gamebug123");
  await fireEvent.press(screen.getByTestId("login-entrar"));
  await screen.findByText("Olá, qa_user!");
  await act(() => atrasada.responder());
  await act(() => jest.advanceTimersByTimeAsync(500));
  expect(removidos(api)).toEqual(["3"]);
});
