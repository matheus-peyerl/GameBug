import { act, fireEvent, screen, waitFor, within } from "@testing-library/react-native";
import type { Subscription } from "@gamebug/shared";
import { type Falsa, mockApi, pendente, problema, type Rota, semRede } from "../../test/api";
import { abrir, limpar, LOGIN, ok } from "../../test/app";
import { assinatura, cobranca, PENDENTE, planos, SEM_ASSINATURA } from "../../test/biblioteca";
import { CATALOGO, escolher, pagina } from "../../test/jogos";
import { puxar } from "../../test/tela";
import { VARIANTES } from "../presentation/ids";

beforeEach(limpar);

const CARTAO = { numero: "4111 1111 1111 1111", nome: "Ana Souza", validade: "12/30", cvv: "123" };
const criada = (a: Subscription): Falsa => ({ status: 201, body: { assinatura: a, cobranca: null } });
const mudou = (a: Subscription) => ok({ assinatura: a, cobranca: null });
const ATIVA = assinatura({ status: "ativa", teste_ate: null });
const BASICO = assinatura({
  status: "ativa",
  plano: "basico",
  teste_ate: null,
  periodo_inicio: "2025-12-20",
  periodo_fim: "2026-01-19",
  proxima_cobranca: { data: "2026-01-20", valor: 29.9, plano: "basico" },
});
const CANCELADA = assinatura({ status: "cancelada", proxima_cobranca: null, acesso_ate: "2026-01-16" });

async function abrirAssinatura(rotas: Record<string, Rota> = {}, variantes: string[] = []) {
  const api = mockApi({ ...LOGIN, ...SEM_ASSINATURA, ...rotas });
  await abrir("/assinatura", { logado: true, variantes });
  await screen.findByTestId("plano-basico");
  return api;
}
/** Uma assinatura que o servidor vai trocando. */
function comEstado(inicial: Subscription | null) {
  const s = { atual: inicial };
  const rota = () => (s.atual ? ok(s.atual) : SEM_ASSINATURA["GET /subscription"]);
  return { s, rota };
}
const tocar = async (id: string) => fireEvent.press(await screen.findByTestId(id));
async function preencher(dados: Partial<typeof CARTAO> = {}) {
  for (const [campo, valor] of Object.entries({ ...CARTAO, ...dados }))
    await fireEvent.changeText(await screen.findByTestId(`assinatura-${campo}`), valor);
}
const status = () => screen.findByTestId("assinatura-status");

describe("assinar", () => {
  test("comparativo sem selo e com o teste grátis", async () => {
    await abrirAssinatura();
    const basico = within(screen.getByTestId("plano-basico"));
    expect(basico.getByText(/^R\$\s29,90\/mês$/)).toBeOnTheScreen();
    expect(basico.getByText("10 jogos")).toBeOnTheScreen();
    expect(screen.getAllByText("Começar teste grátis de 7 dias")).toHaveLength(2);
    expect(screen.queryByText("Seu plano")).toBeNull();
    expect(await screen.findByText("Nenhuma cobrança ainda.")).toBeOnTheScreen();
  });

  test("teste grátis: resumo, corpo do pedido e a assinatura na tela, sem o formulário", async () => {
    const { s, rota } = comEstado(null);
    const api = await abrirAssinatura({
      "GET /subscription": rota,
      "POST /subscription": () => criada((s.atual = assinatura())),
    });
    await tocar("plano-premium-teste");
    expect(await screen.findByTestId("assinatura-resumo")).toHaveTextContent(
      /^Teste grátis até 16\/01\/2026, depois R\$\s49,90\/mês$/,
    );
    expect(screen.getByTestId("assinatura-numero").props.inputMode ?? "numeric").toBe("numeric");
    await preencher();
    await tocar("assinatura-confirmar");
    expect(await status()).toHaveTextContent("Em teste grátis");
    expect(screen.getByTestId("assinatura-proxima")).toHaveTextContent(
      /^Próxima cobrança: R\$\s49,90 em 17\/01\/2026$/,
    );
    expect(api.de("POST /subscription").map((p) => p.body)).toEqual([
      { plano: "premium", teste_gratis: true, cartao: CARTAO },
    ]);
    expect(screen.queryByTestId("assinatura-numero")).toBeNull();
    expect(screen.queryByTestId("plano-basico-assinar")).toBeNull();
    expect(within(screen.getByTestId("plano-premium")).getByText("Seu plano")).toBeOnTheScreen();
  });

  test("o relógio andou com o formulário aberto: o resumo acompanha", async () => {
    let hoje = "2026-01-10";
    await abrirAssinatura({ "GET /plans": () => ok(planos({ hoje })) });
    await tocar("plano-premium-teste");
    expect(await screen.findByTestId("assinatura-resumo")).toHaveTextContent(/até 16\/01\/2026/);
    hoje = "2026-01-13";
    await puxar();
    await waitFor(() =>
      expect(screen.getByTestId("assinatura-resumo")).toHaveTextContent(/até 19\/01\/2026/),
    );
  });

  test("resposta perdida e assinatura encerrada depois: o formulário não reabre sozinho", async () => {
    const { s, rota } = comEstado(null);
    await abrirAssinatura({
      "GET /subscription": rota,
      "POST /subscription": () => {
        s.atual = ATIVA;
        return semRede();
      },
    });
    await tocar("plano-premium-assinar");
    await preencher();
    await tocar("assinatura-confirmar");
    await status();
    s.atual = assinatura({ status: "encerrada", proxima_cobranca: null });
    await puxar();
    expect(await screen.findByTestId("plano-basico-assinar")).toBeOnTheScreen();
    expect(screen.queryByTestId("assinatura-numero")).toBeNull();
  });

  test("teste grátis já usado: só Assinar", async () => {
    await abrirAssinatura({ "GET /plans": ok(planos({ teste_gratis_disponivel: false })) });
    expect(screen.queryByText(/^Começar teste/)).toBeNull();
    await tocar("plano-basico-assinar");
    expect(await screen.findByTestId("assinatura-resumo")).toHaveTextContent(/^Básico — R\$\s29,90\/mês$/);
  });

  test("campos inválidos não enviam; 422 vai ao campo; 402 vira aviso e mantém os dados", async () => {
    let r = problema(422, "x", { errors: [{ campo: "cartao.validade", mensagem: "Cartão vencido." }] });
    const api = await abrirAssinatura({ "POST /subscription": () => r });
    await tocar("plano-basico-assinar");
    await tocar("assinatura-confirmar");
    expect(await screen.findByTestId("assinatura-numero-erro")).toBeOnTheScreen();
    expect(api.de("POST /subscription")).toHaveLength(0);
    await preencher();
    await tocar("assinatura-confirmar");
    expect(await screen.findByTestId("assinatura-validade-erro")).toHaveTextContent("Cartão vencido.");
    r = problema(402, "Saldo insuficiente.");
    await fireEvent.changeText(screen.getByTestId("assinatura-validade"), "11/30");
    await tocar("assinatura-confirmar");
    expect(await screen.findByTestId("assinatura-alerta")).toHaveTextContent("Saldo insuficiente.");
    expect(screen.getByTestId("assinatura-numero")).toHaveDisplayValue(CARTAO.numero);
  });

  test("dois toques antes de a tela mudar: um envio", async () => {
    const lenta = pendente(criada(ATIVA));
    const api = await abrirAssinatura({ "POST /subscription": lenta.rota });
    await tocar("plano-basico-assinar");
    await preencher();
    const onClick = screen.getByTestId("assinatura-confirmar").props.onClick as (e: object) => void;
    await act(() => {
      onClick({});
      onClick({});
    });
    await act(() => jest.advanceTimersByTimeAsync(100));
    expect(screen.getByTestId("assinatura-confirmar")).toBeDisabled();
    await act(() => lenta.responder());
    expect(api.de("POST /subscription")).toHaveLength(1);
  });

  test("resposta perdida, mas gravada: a tela relê e mostra a assinatura", async () => {
    const { s, rota } = comEstado(null);
    await abrirAssinatura({
      "GET /subscription": rota,
      "POST /subscription": () => {
        s.atual = ATIVA;
        return semRede();
      },
    });
    await tocar("plano-premium-assinar");
    await preencher();
    await tocar("assinatura-confirmar");
    expect(await status()).toHaveTextContent("Ativa");
    expect(screen.queryByTestId("assinatura-confirmar")).toBeNull();
  });
});

describe("minha assinatura", () => {
  test("upgrade mostra o valor proporcional e só cobra depois de confirmar", async () => {
    const { s, rota } = comEstado(BASICO);
    const api = await abrirAssinatura({
      "GET /subscription": rota,
      "PATCH /subscription": () => mudou((s.atual = { ...BASICO, plano: "premium" })),
    });
    await tocar("assinatura-mudar-premium");
    // 31 dias de período, 10 restantes: R$ 20,00 × 10 ÷ 31.
    expect(await screen.findByTestId("assinatura-upgrade-texto")).toHaveTextContent(
      /^Mudar para Premium agora custa R\$\s6,45 \(valor proporcional\)\.$/,
    );
    expect(api.de("PATCH /subscription")).toHaveLength(0);
    await tocar("assinatura-confirmar-mudanca");
    await waitFor(() => expect(screen.getByTestId("assinatura-plano")).toHaveTextContent("Premium"));
    expect(api.de("PATCH /subscription").map((p) => p.body)).toEqual([{ plano: "premium" }]);
    expect(screen.queryByTestId("assinatura-upgrade-texto")).toBeNull();
  });

  test("downgrade agendado e desfeito", async () => {
    const { s, rota } = comEstado(ATIVA);
    await abrirAssinatura({
      "GET /subscription": rota,
      "PATCH /subscription": (p) =>
        mudou(
          (s.atual = {
            ...ATIVA,
            downgrade_para: (p.body as { plano: string }).plano === "basico" ? "basico" : null,
          }),
        ),
    });
    await tocar("assinatura-mudar-basico");
    expect(await screen.findByTestId("assinatura-downgrade")).toHaveTextContent(
      "Muda para Básico em 17/01/2026",
    );
    await tocar("assinatura-manter");
    await waitFor(() => expect(screen.queryByTestId("assinatura-downgrade")).toBeNull());
  });

  test("cancelar pede confirmação; reativar volta ao que era", async () => {
    const { s, rota } = comEstado(ATIVA);
    await abrirAssinatura({
      "GET /subscription": rota,
      "DELETE /subscription": () => ok((s.atual = CANCELADA)),
      "POST /subscription/reactivate": () => ok((s.atual = ATIVA)),
    });
    await tocar("assinatura-cancelar");
    expect(await screen.findByText("Cancelar assinatura?")).toBeOnTheScreen();
    expect(screen.getByText("Você mantém o acesso até 16/01/2026.")).toBeOnTheScreen();
    await tocar("assinatura-dialogo-confirmar");
    await waitFor(() => expect(screen.getByTestId("assinatura-status")).toHaveTextContent("Cancelada"));
    expect(screen.queryByText("Cancelar assinatura?")).toBeNull();
    expect(screen.getByTestId("assinatura-proxima")).toHaveTextContent("Acesso até 16/01/2026");
    await tocar("assinatura-reativar");
    await waitFor(() => expect(screen.getByTestId("assinatura-status")).toHaveTextContent("Ativa"));
  });

  test("erro ao cancelar aparece no diálogo, que continua aberto", async () => {
    await abrirAssinatura({
      "GET /subscription": ok(ATIVA),
      "DELETE /subscription": problema(503, "O serviço está fora do ar."),
    });
    await tocar("assinatura-cancelar");
    await tocar("assinatura-dialogo-confirmar");
    expect(await screen.findByText("O serviço está fora do ar.")).toBeOnTheScreen();
    expect(screen.getByText("Cancelar assinatura?")).toBeOnTheScreen();
    await tocar("assinatura-dialogo-voltar");
    await waitFor(() => expect(screen.queryByText("Cancelar assinatura?")).toBeNull());
  });

  test.each([
    [[], 0, "Ativa"],
    [[VARIANTES.dialogo], 1, "Cancelada"],
  ])("Voltar do Android no diálogo, com as variações %j", async (variantes, envios, final) => {
    const { s, rota } = comEstado(ATIVA);
    const api = await abrirAssinatura(
      { "GET /subscription": rota, "DELETE /subscription": () => ok((s.atual = CANCELADA)) },
      variantes,
    );
    await tocar("assinatura-cancelar");
    await screen.findByText("Cancelar assinatura?");
    const [dialogo] = screen.container.queryAll((e) => typeof e.props.onRequestClose === "function");
    await act(() => (dialogo?.props.onRequestClose as () => void)());
    await waitFor(() => expect(screen.queryByText("Cancelar assinatura?")).toBeNull());
    await waitFor(() => expect(screen.getByTestId("assinatura-status")).toHaveTextContent(final));
    expect(api.de("DELETE /subscription")).toHaveLength(envios);
  });

  test("pendente: aviso, Pagar agora recusado e troca de cartão que paga", async () => {
    const { s, rota } = comEstado(PENDENTE);
    const api = await abrirAssinatura({
      "GET /subscription": rota,
      "POST /subscription/retry": problema(402, "Pagamento recusado pelo emissor."),
      "PUT /subscription/card": () => mudou((s.atual = ATIVA)),
    });
    expect(await screen.findByTestId("assinatura-aviso-pendente")).toHaveTextContent(
      /Saldo insuficiente\. Atualize o cartão até 14\/01\/2026/,
    );
    await tocar("assinatura-pagar-agora");
    expect(await screen.findByTestId("assinatura-erro")).toHaveTextContent(
      "Pagamento recusado pelo emissor.",
    );
    // A recusa entra no histórico: ele é relido.
    expect(api.de("GET /subscription/charges").length).toBeGreaterThan(1);
    await tocar("assinatura-trocar-cartao");
    await preencher();
    await tocar("assinatura-confirmar");
    await waitFor(() => expect(screen.getByTestId("assinatura-status")).toHaveTextContent("Ativa"));
    expect(api.de("PUT /subscription/card")[0]?.body).toEqual({ cartao: CARTAO });
    expect(screen.queryByTestId("assinatura-numero")).toBeNull();
  });

  test("trocar o cartão com a assinatura ativa fecha o formulário e mostra o novo final", async () => {
    const novo = { ...ATIVA, cartao: { final: "4242", validade: "12/30" } };
    const { s, rota } = comEstado(ATIVA);
    await abrirAssinatura({
      "GET /subscription": rota,
      "PUT /subscription/card": () => mudou((s.atual = novo)),
    });
    await tocar("assinatura-trocar-cartao");
    await preencher();
    await tocar("assinatura-confirmar");
    await waitFor(() => expect(screen.getByTestId("assinatura-cartao")).toHaveTextContent("final 4242"));
    expect(screen.queryByTestId("assinatura-numero")).toBeNull();
  });

  test("histórico, e encerrada volta a oferecer os planos", async () => {
    await abrirAssinatura({
      "GET /subscription": ok(assinatura({ status: "encerrada", proxima_cobranca: null })),
      "GET /plans": ok(planos({ teste_gratis_disponivel: false })),
      "GET /subscription/charges": ok([
        cobranca({
          id: "c2",
          numero: "AS-0002",
          tipo: "renovacao",
          status: "recusada",
          motivo: "Cartão vencido.",
        }),
        cobranca(),
      ]),
    });
    const linha = within(await screen.findByTestId("cobranca-AS-0002"));
    expect(linha.getByText("Renovação Básico")).toBeOnTheScreen();
    expect(linha.getByText("Recusada: Cartão vencido.")).toBeOnTheScreen();
    expect(screen.getByTestId("cobranca-AS-0001")).toBeOnTheScreen();
    expect(screen.queryByTestId("assinatura-status")).toBeNull();
    expect(screen.getByTestId("plano-basico-assinar")).toBeEnabled();
  });
});

test("Ver os jogos do plano abre Jogos filtrado, e o filtro sai em Limpar filtros", async () => {
  const api = await abrirAssinatura({
    ...CATALOGO,
    "GET /games?plano=basico&pagina=1": ok(pagina(1, 10)),
    "GET /games?plano=premium&pagina=1": ok(pagina(1, 20)),
  });
  await tocar("plano-basico-jogos");
  await waitFor(() => expect(screen).toHavePathname("/jogos"));
  expect(await screen.findByText("10 jogos encontrados")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Filtros" }));
  await escolher("Plano", "Premium");
  await fireEvent.press(screen.getByRole("button", { name: "Aplicar" }));
  expect(await screen.findByText("20 jogos encontrados")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole("button", { name: "Filtros" }));
  await fireEvent.press(screen.getByRole("button", { name: "Limpar filtros" }));
  await fireEvent.press(screen.getByRole("button", { name: "Aplicar" }));
  expect(await screen.findByText("40 jogos encontrados")).toBeOnTheScreen();
  expect(api.de("GET /games?plano=basico&pagina=1")).toHaveLength(1);
});
