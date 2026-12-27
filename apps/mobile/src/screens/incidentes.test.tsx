import { MSG_FORA_DO_AR, MSG_MANUTENCAO, MSG_PAGAMENTO_FORA } from "@gamebug/shared";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react-native";
import { router } from "expo-router";
import { canal, mockApi, pendente, problema, type Rota } from "../../test/api";
import { abrir, carrinho, limpar, LOGIN, ok } from "../../test/app";
import { UM } from "../../test/compra";
import { desejos } from "../../test/desejos";
import { eventoIncidente } from "../../test/notificacoes";
import { perfil, PERFIL } from "../../test/perfil";
import { conexao, segundoPlano } from "../../test/tela";
import { VARIANTES } from "../presentation/ids";

beforeEach(async () => {
  jest.clearAllMocks();
  await limpar();
});

const fora = (motivo: string, detail: string, retry = "2") => ({
  ...problema(503, detail, { motivo }),
  headers: { "Retry-After": retry },
});
const passar = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
const FAIXA = "Sem conexão com a internet.";

describe("site fora do ar", () => {
  /** Perfil aberto com um nome digitado; `queda.ligada` põe o servidor inteiro fora. */
  async function comRascunho(motivo = "fora_do_ar", detail = MSG_FORA_DO_AR) {
    const queda = { ligada: false };
    const rota =
      (r: Rota): Rota =>
      (p) =>
        queda.ligada ? fora(motivo, detail) : typeof r === "function" ? r(p) : r;
    const rotas = { ...LOGIN, ...PERFIL, "PATCH /profile": ok(perfil({ nome_exibicao: "Rascunho" })) };
    const api = mockApi(Object.fromEntries(Object.entries(rotas).map(([k, r]) => [k, rota(r)])));
    await abrir("/perfil", { logado: true });
    await fireEvent.changeText(await screen.findByTestId("perfil-nome"), "Rascunho");
    queda.ligada = true;
    await fireEvent.press(screen.getByTestId("perfil-salvar"));
    return { api, queda };
  }

  test.each([
    ["fora_do_ar", MSG_FORA_DO_AR, "O GameBug está fora do ar"],
    ["manutencao", MSG_MANUTENCAO, "Estamos em manutenção"],
  ])("%s: cobre a tela, volta sozinho e o que foi digitado continua", async (motivo, detail, titulo) => {
    const { queda, api } = await comRascunho(motivo, detail);
    expect(await screen.findByText(titulo)).toBeOnTheScreen();
    expect(screen.getAllByText(detail).length).toBeGreaterThan(0);
    expect(screen.getByText(/^Tentaremos de novo em [12] s$/)).toBeOnTheScreen();
    // O Voltar do Android não tira o aviso.
    await fireEvent(screen.getByTestId("incidente"), "requestClose");
    expect(screen.getByText(titulo)).toBeOnTheScreen();
    await passar(3000);
    expect(screen.getByText(titulo)).toBeOnTheScreen();
    queda.ligada = false;
    const antes = api.de("GET /profile").length;
    await passar(3000);
    await waitFor(() => expect(screen.queryByText(titulo)).toBeNull());
    expect(await screen.findByText("Conexão restabelecida.")).toBeOnTheScreen();
    expect(screen.getByTestId("perfil-nome")).toHaveDisplayValue("Rascunho");
    await waitFor(() => expect(api.de("GET /profile").length).toBeGreaterThan(antes));
  });

  test("app aberto com o GameBug fora do ar: na volta, entra e avisa", async () => {
    let no_ar = false;
    mockApi({
      ...LOGIN,
      "GET /auth/me": () => (no_ar ? LOGIN["GET /auth/me"] : fora("fora_do_ar", MSG_FORA_DO_AR)),
    });
    await abrir("/inicio", { logado: true });
    await screen.findByText("O GameBug está fora do ar");
    no_ar = true;
    await fireEvent.press(within(screen.getByTestId("incidente")).getByText("Tentar de novo"));
    expect(await screen.findByText("Olá, qa_user!")).toBeOnTheScreen();
    expect(screen.getByText("Conexão restabelecida.")).toBeOnTheScreen();
  });

  test("Tentar de novo não espera a contagem", async () => {
    const { queda } = await comRascunho();
    await screen.findByText("O GameBug está fora do ar");
    queda.ligada = false;
    await fireEvent.press(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(screen.queryByText("O GameBug está fora do ar")).toBeNull());
  });

  test("pagamento fora: a mensagem fica na tela, sem aviso por cima", async () => {
    mockApi({
      ...LOGIN,
      ...PERFIL,
      "PATCH /profile": fora("pagamento_fora", MSG_PAGAMENTO_FORA),
    });
    await abrir("/perfil", { logado: true });
    await fireEvent.press(await screen.findByTestId("perfil-salvar"));
    expect(await screen.findByText(MSG_PAGAMENTO_FORA)).toBeOnTheScreen();
    expect(screen.queryByTestId("incidente")).toBeNull();
  });
});

test("manutenção avisada: faixa com a contagem até começar", async () => {
  const c = canal();
  mockApi({ ...LOGIN, "GET /notifications/stream": c.resposta });
  await abrir("/inicio", { logado: true });
  await screen.findByText("Olá, qa_user!");
  await act(async () => {
    c.enviar(eventoIncidente({ inicio: new Date(Date.now() + 5000).toISOString() }));
    await Promise.resolve();
  });
  expect(await screen.findByText(/^Manutenção em [45] s$/)).toBeOnTheScreen();
  await passar(6000);
  expect(screen.queryByText(/^Manutenção em/)).toBeNull();
});

test("manutenção avisada e segundo plano: na volta, a faixa segue o que o canal novo disser", async () => {
  const plano = segundoPlano();
  let c = canal();
  mockApi({ ...LOGIN, "GET /notifications/stream": () => (c = canal()).resposta });
  await abrir("/inicio", { logado: true });
  await screen.findByText("Olá, qa_user!");
  const avisar = () =>
    act(async () => {
      c.enviar(eventoIncidente({ inicio: new Date(Date.now() + 60_000).toISOString() }));
      await Promise.resolve();
    });
  // Avisada com o app em segundo plano: o canal novo conta.
  await plano("background");
  await plano("active");
  await avisar();
  expect(await screen.findByText(/^Manutenção em \d+ s$/)).toBeOnTheScreen();
  // Cancelada com o app em segundo plano: o canal novo não a traz.
  await plano("background");
  await plano("active");
  await waitFor(() => expect(screen.queryByText(/^Manutenção em/)).toBeNull());
});

test("passados 5 s, o botão tocado diz que está demorando", async () => {
  const lenta = pendente(ok(perfil()));
  mockApi({ ...LOGIN, ...PERFIL, "PATCH /profile": lenta.rota });
  await abrir("/perfil", { logado: true });
  await fireEvent.press(await screen.findByTestId("perfil-salvar"));
  await passar(4000);
  expect(screen.queryByText("Isso está demorando mais que o normal.")).toBeNull();
  await passar(1500);
  expect(screen.getAllByText("Isso está demorando mais que o normal.")).toHaveLength(1);
  await act(() => lenta.responder());
  await waitFor(() => expect(screen.queryByText("Isso está demorando mais que o normal.")).toBeNull());
});

describe("sem internet", () => {
  test("a faixa aparece, a tela continua e, na volta, tudo é relido", async () => {
    const api = mockApi({ ...LOGIN, "GET /cart": ok(UM) });
    await abrir("/carrinho", { logado: true });
    await screen.findByText("Vale dos Ecos");
    await conexao(false);
    expect(await screen.findByText(FAIXA)).toBeOnTheScreen();
    expect(screen.getByText("Vale dos Ecos")).toBeOnTheScreen();
    const antes = api.de("GET /cart").length;
    await conexao(true);
    await waitFor(() => expect(screen.queryByText(FAIXA)).toBeNull());
    await waitFor(() => expect(api.de("GET /cart").length).toBeGreaterThan(antes));
  });

  test("variação `semRede`: a tela some até a conexão voltar", async () => {
    mockApi({ ...LOGIN, "GET /cart": ok(UM) });
    await abrir("/carrinho", { logado: true, variantes: [VARIANTES.semRede] });
    await screen.findByText("Vale dos Ecos");
    await conexao(false);
    await waitFor(() => expect(screen.queryByText("Vale dos Ecos")).toBeNull());
    expect(screen.queryByText(FAIXA)).toBeNull();
    await conexao(true);
    expect(await screen.findByText("Vale dos Ecos")).toBeOnTheScreen();
  });
});

describe("segundo plano", () => {
  test("voltar relê os dados e mantém o carrinho", async () => {
    const plano = segundoPlano();
    const api = mockApi({ ...LOGIN, "GET /cart": ok(UM) });
    await abrir("/carrinho", { logado: true });
    await screen.findByText("Vale dos Ecos");
    const antes = api.de("GET /cart").length;
    await plano("background");
    await plano("active");
    await waitFor(() => expect(api.de("GET /cart").length).toBeGreaterThan(antes));
    expect(screen.getByText("Vale dos Ecos")).toBeOnTheScreen();
  });

  test("variação `carrinhoVolta`: volta vazio e só uma ação no carrinho o traz", async () => {
    const plano = segundoPlano();
    mockApi({
      ...LOGIN,
      "GET /cart": ok(UM),
      "GET /wishlist": ok(desejos(8)),
      "POST /cart/items": { status: 201, body: UM },
    });
    await abrir("/carrinho", { logado: true, variantes: [VARIANTES.carrinhoVolta] });
    await screen.findByText("Vale dos Ecos");
    await plano("background");
    await plano("active");
    expect(await screen.findByText("Seu carrinho está vazio")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("tab", { name: "Conta" }));
    await fireEvent.press(await screen.findByRole("tab", { name: "Carrinho" }));
    await passar(500);
    expect(screen.getByText("Seu carrinho está vazio")).toBeOnTheScreen();
    await act(() => router.navigate("/lista-de-desejos"));
    await fireEvent.press(await screen.findByRole("button", { name: "Adicionar Jogo 8 ao carrinho" }));
    await act(() => router.navigate("/carrinho"));
    expect(await screen.findByText("Vale dos Ecos")).toBeOnTheScreen();
  });

  test("carrinho vazio de verdade continua vazio", async () => {
    const plano = segundoPlano();
    mockApi({ ...LOGIN, "GET /cart": ok(carrinho([])) });
    await abrir("/carrinho", { logado: true });
    await plano("background");
    await plano("active");
    expect(await screen.findByText("Seu carrinho está vazio")).toBeOnTheScreen();
  });
});
