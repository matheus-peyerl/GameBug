import type { CartItem, GameDetail } from "@gamebug/shared";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { mockApi, pendente, problema, type Rota, semRede } from "../../test/api";
import { abrir, carrinho, limpar, LOGIN, ME, ok } from "../../test/app";
import { calendario, diaMostrado, escolherDia } from "../../test/calendario";
import { item, VALE } from "../../test/compra";
import { DETALHE, escolher } from "../../test/jogos";
import { VARIANTES } from "../presentation/ids";

beforeEach(async () => {
  jest.clearAllMocks();
  await limpar();
});

const SLUG = DETALHE.slug;
const ALUGUEL: CartItem = item(3, "Vale dos Ecos", {
  tipo: "aluguel",
  dias: 7,
  inicio: "2026-01-20",
  ultimo_dia: "2026-01-26",
  preco: 14.9,
  preco_vigente: 14.9,
});
const RENOVACAO: CartItem = { ...ALUGUEL, inicio: null, ultimo_dia: "2026-01-21", renovacao_de: "a1" };
const ATUAL = { id: "a1", status: "ativo", vence_em: "2026-01-15T03:00:00.000Z" } as const;
const erroCampo = (campo: string, mensagem: string) =>
  problema(422, "Dados inválidos.", { errors: [{ campo, mensagem }] });

async function abrirJogo(
  jogo: Partial<GameDetail> = {},
  rotas: Record<string, Rota> = {},
  variantes: string[] = [],
) {
  const api = mockApi({
    ...LOGIN,
    [`GET /games/${SLUG}`]: ok({ ...DETALHE, ...jogo }),
    [`GET /games/${SLUG}/reviews?pagina=1`]: ok({
      itens: [],
      pagina: 1,
      tamanho: 5,
      total: 0,
      total_paginas: 0,
    }),
    ...rotas,
  });
  await abrir(`/jogo/${SLUG}`, { logado: true, variantes });
  return api;
}
const botao = (name: string) => screen.getByRole("button", { name });
const tocar = async (name: string | RegExp) => fireEvent.press(await screen.findByRole("button", { name }));
async function abrirPainel() {
  await waitFor(() => expect(botao("Alugar")).toBeEnabled());
  await tocar("Alugar");
  await screen.findByText("Período");
}
const periodo = (n: number) =>
  fireEvent.press(screen.getByRole("radio", { name: new RegExp(`^${n} dias — `) }));

describe("alugar pelo detalhe", () => {
  test("período com preço, início em hoje, vencimento e envio", async () => {
    const api = await abrirJogo({}, { "POST /cart/items": { status: 201, body: carrinho([ALUGUEL]) } });
    await abrirPainel();
    expect(screen.getByRole("radio", { name: /^3 dias — R\$\s9,90$/ })).not.toBeChecked();
    expect(botao("Início: 10/01/2026")).toBeOnTheScreen();
    expect(screen.queryByText(/^Vence em/)).toBeNull();
    await periodo(3);
    expect(screen.getByText("Vence em 13/01/2026 às 00:00")).toBeOnTheScreen();
    await tocar("Início: 10/01/2026");
    await escolherDia("2026-01-20");
    await periodo(7);
    expect(screen.getByText("Vence em 27/01/2026 às 00:00")).toBeOnTheScreen();
    await tocar("Adicionar ao carrinho");
    expect(await screen.findByText("Adicionado ao carrinho")).toBeOnTheScreen();
    expect(api.de("POST /cart/items").map((p) => p.body)).toEqual([
      { jogo_id: 3, tipo: "aluguel", dias: 7, inicio: "2026-01-20" },
    ]);
    // O painel fecha: o jogo já está no carrinho.
    await waitFor(() => expect(screen.queryByText("Período")).toBeNull());
    expect(botao("Ver carrinho")).toBeOnTheScreen();
  });

  test("o calendário vai de hoje a hoje + 30, pelo relógio da sessão", async () => {
    await abrirJogo();
    await abrirPainel();
    await tocar("Início: 10/01/2026");
    const { mode, value, minimumDate, maximumDate } = calendario();
    expect(mode).toBe("date");
    expect([value, minimumDate, maximumDate].map(diaMostrado)).toEqual([
      "2026-01-10",
      "2026-01-10",
      "2026-02-09",
    ]);
  });

  test("sem período, avisa e não envia", async () => {
    const api = await abrirJogo();
    await abrirPainel();
    await tocar("Adicionar ao carrinho");
    expect(await screen.findByText("Escolha o período.")).toBeOnTheScreen();
    expect(api.de("POST /cart/items")).toHaveLength(0);
    await periodo(3);
    expect(screen.queryByText("Escolha o período.")).toBeNull();
  });

  test("422 aparece no campo e some ao trocar a data; 409 aparece como aviso", async () => {
    let resposta = erroCampo("inicio", "A data de início não pode ser no passado.");
    await abrirJogo({}, { "POST /cart/items": () => resposta });
    await abrirPainel();
    await periodo(3);
    await tocar("Adicionar ao carrinho");
    expect(await screen.findByText("A data de início não pode ser no passado.")).toBeOnTheScreen();
    await tocar("Início: 10/01/2026");
    await escolherDia("2026-01-12");
    expect(screen.queryByText("A data de início não pode ser no passado.")).toBeNull();
    resposta = problema(409, "Este jogo está num pedido aguardando pagamento.");
    await tocar("Adicionar ao carrinho");
    expect(await screen.findByText("Este jogo está num pedido aguardando pagamento.")).toBeOnTheScreen();
  });

  test("resposta perdida: relê o carrinho e não deixa adicionar de novo", async () => {
    let atual = carrinho([]);
    const api = await abrirJogo(
      {},
      {
        "GET /cart": () => ok(atual),
        "POST /cart/items": () => {
          atual = carrinho([ALUGUEL]);
          return semRede();
        },
      },
    );
    await abrirPainel();
    await periodo(7);
    await tocar("Adicionar ao carrinho");
    await waitFor(() => expect(screen.queryByRole("button", { name: "Adicionar ao carrinho" })).toBeNull());
    expect(botao("Ver carrinho")).toBeOnTheScreen();
    expect(api.de("POST /cart/items")).toHaveLength(1);
  });

  test("toque duplo envia uma vez", async () => {
    const espera = pendente({ status: 201, body: carrinho([ALUGUEL]) });
    const api = await abrirJogo({}, { "POST /cart/items": espera.rota });
    await abrirPainel();
    await periodo(7);
    const onClick = botao("Adicionar ao carrinho").props.onClick as (e: object) => void;
    await act(() => {
      onClick({});
      onClick({});
    });
    await act(() => espera.responder());
    await screen.findByText("Adicionado ao carrinho");
    expect(api.de("POST /cart/items")).toHaveLength(1);
  });

  test.each([
    ["comprado", { na_biblioteca: true }, [], null],
    ["incluso no plano", { incluso_na_assinatura: true }, [], "Este jogo está incluso na sua assinatura."],
    ["no carrinho como compra", {}, [VALE], "Este jogo está no carrinho para compra."],
  ] as const)("Alugar desativado: %s", async (_, jogo, itens, dica) => {
    await abrirJogo(jogo, { "GET /cart": ok(carrinho([...itens])) });
    await screen.findByRole("header", { name: "Vale dos Ecos" });
    if (dica !== null) expect(await screen.findByText(dica)).toBeOnTheScreen();
    expect(botao("Alugar")).toBeDisabled();
  });

  test("com aluguel atual, o painel só renova: período, sem data", async () => {
    const api = await abrirJogo(
      { aluguel_atual: ATUAL },
      { "POST /rentals/a1/renew": { status: 201, body: carrinho([RENOVACAO]) } },
    );
    await abrirPainel();
    expect(screen.getByText("Alugado até 14/01/2026")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Início/ })).toBeNull();
    await periodo(7);
    await tocar("Renovar");
    await screen.findByText("Adicionado ao carrinho");
    expect(api.de("POST /rentals/a1/renew")[0]?.body).toEqual({ dias: 7 });
  });

  test("o aluguel venceu com o painel aberto: avisa e o painel vira o de um aluguel novo", async () => {
    let atual: GameDetail["aluguel_atual"] = ATUAL;
    await abrirJogo(
      {},
      {
        [`GET /games/${SLUG}`]: () => ok({ ...DETALHE, aluguel_atual: atual }),
        "POST /rentals/a1/renew": () => {
          atual = null;
          return problema(409, "Este aluguel expirou. Alugue de novo.");
        },
      },
    );
    await abrirPainel();
    await periodo(7);
    await tocar("Renovar");
    expect(await screen.findByText("Este aluguel expirou. Alugue de novo.")).toBeOnTheScreen();
    expect(await screen.findByRole("button", { name: "Início: 10/01/2026" })).toBeOnTheScreen();
  });

  test("voltar ao detalhe relê o jogo", async () => {
    let incluso = false;
    await abrirJogo({}, { [`GET /games/${SLUG}`]: () => ok({ ...DETALHE, incluso_na_assinatura: incluso }) });
    await screen.findByRole("button", { name: "Alugar" });
    await act(() => router.push("/sobre"));
    incluso = true;
    await act(() => router.back());
    expect(await screen.findByText("Este jogo está incluso na sua assinatura.")).toBeOnTheScreen();
  });

  test("variação `data`: fica o dia anterior ao escolhido", async () => {
    await abrirJogo({}, {}, [VARIANTES.data]);
    await abrirPainel();
    await tocar("Início: 10/01/2026");
    await escolherDia("2026-01-20");
    expect(botao("Início: 19/01/2026")).toBeOnTheScreen();
  });
});

describe("aluguel no carrinho", () => {
  async function abrirCarrinho(
    itens: CartItem[],
    rotas: Record<string, Rota> = {},
    variantes: string[] = [],
  ) {
    const api = mockApi({
      ...LOGIN,
      "GET /cart": ok(carrinho(itens, { subtotal: 14.9, total: 14.9 })),
      ...rotas,
    });
    await abrir("/carrinho", { logado: true, variantes });
    await screen.findByText("Vale dos Ecos");
    return api;
  }

  test("trocar o período muda o item e o total", async () => {
    const novo = {
      ...ALUGUEL,
      dias: 14 as const,
      ultimo_dia: "2026-02-02",
      preco: 24.9,
      preco_vigente: 24.9,
    };
    const api = await abrirCarrinho([ALUGUEL], {
      "PATCH /cart/items/3": ok(carrinho([novo], { subtotal: 24.9, total: 24.9 })),
    });
    expect(screen.getByText("Aluguel — 7 dias, de 20/01/2026 a 26/01/2026")).toBeOnTheScreen();
    await escolher("Período de Vale dos Ecos", "14 dias");
    expect(await screen.findByText("Aluguel — 14 dias, de 20/01/2026 a 02/02/2026")).toBeOnTheScreen();
    expect(screen.getByTestId("carrinho-total")).toHaveTextContent(/24,90/);
    expect(api.de("PATCH /cart/items/3").map((p) => p.body)).toEqual([{ dias: 14 }]);
  });

  test.each([
    [[], "2026-01-25"],
    [[VARIANTES.data], "2026-01-24"],
  ])("trocar o início (variações %j) envia %s", async (variantes, enviado) => {
    const api = await abrirCarrinho([ALUGUEL], { "PATCH /cart/items/3": ok(carrinho([ALUGUEL])) }, variantes);
    await tocar("Início: 20/01/2026");
    await escolherDia("2026-01-25");
    await waitFor(() =>
      expect(api.de("PATCH /cart/items/3").map((p) => p.body)).toEqual([{ inicio: enviado }]),
    );
  });

  test("com uma troca em andamento, período e início esperam", async () => {
    const lenta = pendente(ok(carrinho([{ ...ALUGUEL, dias: 14 }])));
    await abrirCarrinho([ALUGUEL], { "PATCH /cart/items/3": lenta.rota });
    await escolher("Período de Vale dos Ecos", "14 dias");
    await waitFor(() => expect(botao("Início: 20/01/2026")).toBeDisabled());
    expect(screen.getByTestId("carrinho-item-vale-dos-ecos-periodo").props.enabled).toBe(false);
    await act(() => lenta.responder());
    await waitFor(() => expect(botao("Início: 20/01/2026")).toBeEnabled());
  });

  test("troca recusada: o item não muda e a mensagem aparece nele", async () => {
    await abrirCarrinho([RENOVACAO], {
      "PATCH /cart/items/3": problema(409, "A renovação passaria do limite de 60 dias."),
    });
    expect(screen.queryByRole("button", { name: /^Início/ })).toBeNull();
    await escolher("Período de Vale dos Ecos", "14 dias");
    expect(await screen.findByText("A renovação passaria do limite de 60 dias.")).toBeOnTheScreen();
    expect(screen.getByText("Renovação — 7 dias, até 21/01/2026")).toBeOnTheScreen();
  });

  test("início que já passou pelo relógio da sessão é apontado", async () => {
    await abrirCarrinho([{ ...ALUGUEL, inicio: "2026-01-09" }]);
    expect(await screen.findByText("A data de início não pode ser no passado.")).toBeOnTheScreen();
  });

  test("compra não tem período nem início", async () => {
    await abrirCarrinho([VALE]);
    expect(screen.queryByRole("button", { name: /^Início/ })).toBeNull();
  });
});

test.each([409, 422])("recusa %i ao alugar relê o carrinho", async (status) => {
  let atual = carrinho([]);
  await abrirJogo(
    {},
    {
      "GET /cart": () => ok(atual),
      "POST /cart/items": () => {
        atual = carrinho([ALUGUEL]);
        return problema(status, "Este jogo já está no carrinho.");
      },
    },
  );
  await abrirPainel();
  await periodo(3);
  await tocar("Adicionar ao carrinho");
  await waitFor(() => expect(botao("Ver carrinho")).toBeOnTheScreen());
});

test("o relógio da sessão, e não o do aparelho, diz que dia é hoje em Brasília", async () => {
  // 02:30 UTC do dia 11 ainda é dia 10 em Brasília.
  const agora = "2026-01-11T02:30:00.000Z";
  await abrirJogo(
    {},
    {
      "GET /cart": ok(carrinho([], { agora })),
      "GET /auth/me": ok({ ...ME, sessao: { ...ME.sessao, agora } }),
    },
  );
  await abrirPainel();
  expect(botao("Início: 10/01/2026")).toBeOnTheScreen();
});
