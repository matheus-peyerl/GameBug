import type { Cart } from "@gamebug/shared";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { BackHandler, DeviceEventEmitter, Dimensions, StyleSheet, type ViewStyle } from "react-native";
import { mockApi, pendente, problema, semRede, type Rota } from "../../test/api";
import { abrir, limpar, LOGIN, ok } from "../../test/app";
import { PEDIDO, UM } from "../../test/compra";
import { escolher } from "../../test/jogos";
import { VARIANTES } from "../presentation/ids";

const RETRATO = { width: 360, height: 800, scale: 1, fontScale: 1 };
const girar = (paisagem: boolean) =>
  act(() => {
    const janela = paisagem ? { ...RETRATO, width: 800, height: 360 } : RETRATO;
    Dimensions.set({ window: janela, screen: janela });
  });

beforeEach(async () => {
  await limpar();
  Dimensions.set({ window: RETRATO, screen: RETRATO });
});
afterEach(() => jest.restoreAllMocks());

const CAMPOS = {
  "checkout-nome": "Ana Teste",
  "checkout-cpf": "529.982.247-25",
  "checkout-email": "qa+1@exemplo.test",
  "checkout-numero": "4111 1111 1111 1111",
  "checkout-nome-cartao": "ANA TESTE",
  "checkout-validade": "12/30",
  "checkout-cvv": "123",
};
const CORPO = {
  comprador: { nome: "Ana Teste", cpf: "529.982.247-25", email: "qa+1@exemplo.test" },
  pagamento: {
    tipo: "cartao",
    numero: "4111 1111 1111 1111",
    nome: "ANA TESTE",
    validade: "12/30",
    cvv: "123",
    parcelas: 1,
  },
  total_esperado: 79.9,
};
const CRIADO = { status: 201, body: PEDIDO };

async function abrirCheckout(rotas: Record<string, Rota> = {}, variantes: string[] = [], cart: Cart = UM) {
  const api = mockApi({
    ...LOGIN,
    "GET /cart": ok(cart),
    [`GET /orders/${PEDIDO.id}`]: ok(PEDIDO),
    ...rotas,
  });
  await abrir("/carrinho", { logado: true, variantes });
  await fireEvent.press(await screen.findByTestId("carrinho-finalizar"));
  await screen.findByTestId("checkout-pagar");
  return api;
}
async function preencher(campos: Partial<typeof CAMPOS> = CAMPOS) {
  for (const [id, valor] of Object.entries(campos)) await fireEvent.changeText(screen.getByTestId(id), valor);
}
const valores = () => Object.keys(CAMPOS).map((id) => screen.getByTestId(id).props.value as string);
const pagar = () => fireEvent.press(screen.getByTestId("checkout-pagar"));
const envios = (api: ReturnType<typeof mockApi>) => api.de("POST /checkout");
const chaves = (api: ReturnType<typeof mockApi>) => envios(api).map((p) => p.headers["Idempotency-Key"]);
const voltarDoAndroid = () =>
  act(() => {
    DeviceEventEmitter.emit("hardwareBackPress");
  });

/** Abre o teclado com `altura` e devolve o espaço que a tela deixou para ele. */
async function espacoComTeclado(altura: number): Promise<number> {
  let rolagem = screen.getByTestId("checkout-total");
  while (typeof rolagem.props.onLayout !== "function" || rolagem.type !== "View")
    rolagem = rolagem.parent as typeof rolagem;
  const tela = rolagem;
  await fireEvent(tela, "layout", {
    persist: () => undefined,
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 800 } },
  });
  await act(() => {
    DeviceEventEmitter.emit("keyboardDidShow", {
      duration: 0,
      endCoordinates: { screenX: 0, screenY: 800 - altura, width: 360, height: altura },
    });
  });
  const estilo = StyleSheet.flatten(tela.props.style as ViewStyle);
  return Number(estilo?.paddingBottom ?? 0);
}

describe("checkout", () => {
  test("carrinho vazio volta ao carrinho", async () => {
    mockApi(LOGIN);
    await abrir("/checkout", { logado: true });
    await waitFor(() => expect(screen).toHavePathname("/carrinho"));
  });

  test("resumo, aviso de treino e o teclado certo em cada campo", async () => {
    await abrirCheckout();
    expect(screen.getByText("Ambiente de treino: use só dados fictícios.")).toBeOnTheScreen();
    expect(screen.getByTestId("checkout-total")).toHaveTextContent("R$ 79,90");
    for (const id of ["checkout-cpf", "checkout-numero", "checkout-validade", "checkout-cvv"])
      expect(screen.getByTestId(id)).toHaveProp("keyboardType", "number-pad");
    expect(screen.getByTestId("checkout-email")).toHaveProp("keyboardType", "email-address");
  });

  test("máscaras e erros por campo, sem enviar", async () => {
    const api = await abrirCheckout();
    await fireEvent.changeText(screen.getByTestId("checkout-cpf"), "52998224725");
    await fireEvent.changeText(screen.getByTestId("checkout-numero"), "4111111111111112");
    await fireEvent.changeText(screen.getByTestId("checkout-validade"), "1225");
    expect(screen.getByTestId("checkout-cpf")).toHaveProp("value", "529.982.247-25");
    expect(screen.getByTestId("checkout-numero")).toHaveProp("value", "4111 1111 1111 1112");
    await pagar();
    expect(await screen.findByTestId("checkout-numero-erro")).toHaveTextContent("Número de cartão inválido.");
    // 12/25 é um mês que existe, mas já passou no relógio da sessão (janeiro de 2026).
    expect(screen.getByTestId("checkout-validade-erro")).toHaveTextContent("Cartão vencido.");
    expect(screen.queryByTestId("checkout-cpf-erro")).toBeNull();
    expect(envios(api)).toHaveLength(0);
  });

  test("parcelas pelo total; ir ao Pix e voltar mantém o cartão", async () => {
    const api = await abrirCheckout({ "POST /checkout": CRIADO }, [], { ...UM, total: 25, subtotal: 25 });
    await preencher();
    await escolher("Parcelas", "2x de R$ 12,50 sem juros");
    await expect(escolher("Parcelas", "3x de R$ 8,33 sem juros")).rejects.toThrow(/inexistente/);
    await fireEvent.press(screen.getByRole("radio", { name: "Pix" }));
    expect(screen.queryByTestId("checkout-numero")).toBeNull();
    await fireEvent.press(screen.getByRole("radio", { name: "Cartão de crédito" }));
    expect(valores()).toEqual(Object.values(CAMPOS));
    await pagar();
    await waitFor(() => expect(envios(api)).toHaveLength(1));
    expect(envios(api)[0]?.body).toMatchObject({ pagamento: { parcelas: 2 } });
  });

  test("aprovado: envia o total mostrado, abre o pedido e Voltar não retorna ao checkout", async () => {
    const api = await abrirCheckout({ "POST /checkout": CRIADO });
    await preencher();
    await pagar();
    expect(await screen.findByTestId("pedido-concluido")).toHaveTextContent("Compra concluída");
    expect(envios(api)[0]?.body).toEqual(CORPO);
    expect(chaves(api)[0]).toMatch(/^[0-9a-f-]{36}$/);
    await act(() => router.back());
    await waitFor(() => expect(screen).toHavePathname("/carrinho"));
  });

  test("Pix não envia os dados do cartão", async () => {
    const api = await abrirCheckout({ "POST /checkout": CRIADO });
    await preencher();
    await fireEvent.press(screen.getByRole("radio", { name: "Pix" }));
    await pagar();
    await waitFor(() => expect(envios(api)).toHaveLength(1));
    expect(envios(api)[0]?.body).toEqual({ ...CORPO, pagamento: { tipo: "pix" } });
  });

  test("dois toques antes de a tela mudar: um envio", async () => {
    const lenta = pendente(CRIADO);
    const api = await abrirCheckout({ "POST /checkout": lenta.rota });
    await preencher();
    const onClick = screen.getByTestId("checkout-pagar").props.onClick as (e: object) => void;
    await act(() => {
      onClick({});
      onClick({});
    });
    await waitFor(() => expect(envios(api)).toHaveLength(1));
    expect(screen.getByRole("button", { name: "Processando..." })).toBeDisabled();
    await act(() => lenta.responder());
    await screen.findByTestId("pedido-concluido");
    expect(envios(api)).toHaveLength(1);
  });

  test("dois toques em Finalizar compra: a confirmação do pedido continua na tela", async () => {
    mockApi({
      ...LOGIN,
      "GET /cart": ok(UM),
      [`GET /orders/${PEDIDO.id}`]: ok(PEDIDO),
      "POST /checkout": CRIADO,
    });
    await abrir("/carrinho", { logado: true });
    const onClick = (await screen.findByTestId("carrinho-finalizar")).props.onClick as (e: object) => void;
    await act(() => {
      onClick({});
      onClick({});
    });
    await screen.findByTestId("checkout-pagar");
    await preencher();
    await pagar();
    await screen.findByTestId("pedido-concluido");
    await act(() => jest.advanceTimersByTimeAsync(500));
    expect(screen).toHavePathname(`/pedido/${PEDIDO.id}`);
    await act(() => router.back());
    await waitFor(() => expect(screen).toHavePathname("/carrinho"));
  });

  test("resposta que chega depois de sair do checkout avisa, sem trocar a tela", async () => {
    const lenta = pendente(CRIADO);
    await abrirCheckout({ "POST /checkout": lenta.rota });
    await preencher();
    await pagar();
    await voltarDoAndroid();
    await waitFor(() => expect(screen).toHavePathname("/carrinho"));
    await act(() => lenta.responder());
    expect(await screen.findByText("Compra concluída: pedido GB-0004.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/carrinho");
    expect(await screen.findByTestId("carrinho-vazio")).toBeOnTheScreen();
  });

  test("recusa que chega depois de sair do checkout também avisa", async () => {
    const lenta = pendente(problema(402, "Saldo insuficiente."));
    await abrirCheckout({ "POST /checkout": lenta.rota });
    await preencher();
    await pagar();
    await voltarDoAndroid();
    await act(() => lenta.responder());
    expect(await screen.findByText("Saldo insuficiente.")).toBeOnTheScreen();
  });

  test("resposta perdida ou 503: a mesma chave; recusa do cartão: chave nova", async () => {
    const respostas: (Rota | Error)[] = [
      semRede(),
      problema(503, "Pagamento fora do ar."),
      problema(402, "Saldo insuficiente."),
      CRIADO,
    ];
    const api = await abrirCheckout({
      "POST /checkout": () => respostas.shift() as Error,
    });
    await preencher();
    await pagar();
    expect(await screen.findByText(/^Não foi possível falar com o servidor/)).toBeOnTheScreen();
    await pagar();
    expect(await screen.findByText("Pagamento fora do ar.")).toBeOnTheScreen();
    await pagar();
    expect(await screen.findByText("Saldo insuficiente.")).toBeOnTheScreen();
    expect(valores()).toEqual(Object.values(CAMPOS));
    await pagar();
    await screen.findByTestId("pedido-concluido");
    const [a, b, c, d] = chaves(api);
    expect([b, c]).toEqual([a, a]);
    expect(d).not.toBe(a);
  });

  test("409 de preço: total novo, formulário mantido e envio com o novo total", async () => {
    let mudou = false;
    const novo = { ...UM, total: 99.9, subtotal: 99.9 };
    const api = await abrirCheckout({
      "GET /cart": () => ok(mudou ? novo : UM),
      "POST /checkout": () => {
        if (mudou) return CRIADO;
        mudou = true;
        return problema(409, "Os preços mudaram. Confira o novo total.", { carrinho: novo });
      },
    });
    await preencher();
    await pagar();
    expect(await screen.findByText("Os preços mudaram. Confira o novo total.")).toBeOnTheScreen();
    await waitFor(() => expect(screen.getByTestId("checkout-total")).toHaveTextContent("R$ 99,90"));
    expect(valores()).toEqual(Object.values(CAMPOS));
    await pagar();
    await waitFor(() => expect(envios(api)[1]?.body).toMatchObject({ total_esperado: 99.9 }));
  });

  test("422 do servidor aparece no campo", async () => {
    await abrirCheckout({
      "POST /checkout": problema(422, "Os dados enviados são inválidos.", {
        errors: [{ campo: "pagamento.validade", mensagem: "Cartão vencido." }],
      }),
    });
    await preencher();
    await pagar();
    expect(await screen.findByTestId("checkout-validade-erro")).toHaveTextContent("Cartão vencido.");
  });

  test("girar mantém os campos; Voltar leva ao carrinho", async () => {
    const sair = jest.spyOn(BackHandler, "exitApp").mockImplementation(() => undefined);
    await abrirCheckout();
    await preencher();
    await girar(true);
    expect(valores()).toEqual(Object.values(CAMPOS));
    await voltarDoAndroid();
    await waitFor(() => expect(screen).toHavePathname("/carrinho"));
    expect(sair).not.toHaveBeenCalled();
  });
});

test("com o teclado aberto, a tela deixa espaço para ele", async () => {
  await abrirCheckout();
  expect(await espacoComTeclado(300)).toBe(300);
});

describe("variações do checkout", () => {
  test("espacoTeclado: a tela não se ajusta ao teclado", async () => {
    await abrirCheckout({}, [VARIANTES.espacoTeclado]);
    expect(await espacoComTeclado(300)).toBe(0);
  });

  test("giro: os campos esvaziam", async () => {
    await abrirCheckout({}, [VARIANTES.giro]);
    await preencher();
    await girar(true);
    expect(valores()).toEqual(Object.keys(CAMPOS).map(() => ""));
  });

  test("voltar: o Voltar do Android fecha o app; o da tela vai ao carrinho", async () => {
    const sair = jest.spyOn(BackHandler, "exitApp").mockImplementation(() => undefined);
    await abrirCheckout({}, [VARIANTES.voltar]);
    await voltarDoAndroid();
    expect(sair).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));
    await waitFor(() => expect(screen).toHavePathname("/carrinho"));
  });

  test("envio: dois toques fazem dois envios com chaves diferentes, e um toque, um", async () => {
    const api = await abrirCheckout({ "POST /checkout": CRIADO }, [VARIANTES.envio]);
    await preencher();
    await pagar();
    await pagar();
    await screen.findByTestId("pedido-concluido", {}, { timeout: 3000 });
    expect(new Set(chaves(api)).size).toBe(2);
  });

  test("envio: com um toque, um envio", async () => {
    const api = await abrirCheckout({ "POST /checkout": CRIADO }, [VARIANTES.envio]);
    await preencher();
    await pagar();
    await screen.findByTestId("pedido-concluido", {}, { timeout: 3000 });
    expect(envios(api)).toHaveLength(1);
  });
});
