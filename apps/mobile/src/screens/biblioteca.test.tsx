import { fireEvent, screen, waitFor, act } from "@testing-library/react-native";
import { router } from "expo-router";
import { mockApi, pendente, problema, type Rota, semRede } from "../../test/api";
import { abrir, carrinho, limpar, LOGIN, ME, ok } from "../../test/app";
import { ACESSO, aluguel, BIBLIOTECA, DO_PLANO, EXPIRADO, PENDENTE } from "../../test/biblioteca";
import { DETALHE, escolher } from "../../test/jogos";
import { puxar } from "../../test/tela";

beforeEach(limpar);

async function abrirBiblioteca(rotas: Record<string, Rota> = {}) {
  const api = mockApi({ ...LOGIN, ...ACESSO, ...rotas });
  await abrir("/biblioteca", { logado: true });
  await screen.findByRole("header", { name: "Biblioteca" });
  return api;
}
const aba = async (name: string) => fireEvent.press(await screen.findByRole("tab", { name }));
const nomes = () => screen.getAllByRole("link").map((l) => l.props.accessibilityLabel as string);

describe("biblioteca", () => {
  test("Comprados: por nome, com a data da compra; o jogo abre o detalhe", async () => {
    await abrirBiblioteca({ [`GET /games/torres-de-cristal`]: ok(DETALHE) });
    expect(await screen.findByText("Comprado em 02/01/2026")).toBeOnTheScreen();
    expect(screen.getByRole("tab", { name: "Comprados" })).toBeSelected();
    expect(nomes()).toEqual(["Ária de Gelo", "Torres de Cristal"]);
    await fireEvent.press(screen.getByRole("link", { name: "Torres de Cristal" }));
    await waitFor(() => expect(screen).toHavePathname("/jogo/torres-de-cristal"));
  });

  test("busca sem acento e ordens", async () => {
    await abrirBiblioteca();
    await screen.findByRole("link", { name: "Ária de Gelo" });
    await escolher("Ordenar por", "Nome (Z–A)");
    expect(nomes()).toEqual(["Torres de Cristal", "Ária de Gelo"]);
    await escolher("Ordenar por", "Adicionados recentemente");
    expect(nomes()).toEqual(["Torres de Cristal", "Ária de Gelo"]);
    await fireEvent.changeText(screen.getByLabelText("Buscar na biblioteca"), "ARIA");
    expect(nomes()).toEqual(["Ária de Gelo"]);
    await fireEvent.changeText(screen.getByLabelText("Buscar na biblioteca"), "xyz");
    expect(screen.getByText('Nenhum jogo encontrado para "xyz".')).toBeOnTheScreen();
  });

  test("Alugados: status, datas e o que dá para fazer em cada um", async () => {
    await abrirBiblioteca({
      "GET /rentals": ok([
        aluguel(),
        EXPIRADO,
        aluguel({
          id: "a3",
          slug: "c",
          nome: "Cedo",
          status: "agendado",
          inicio: "2026-01-20",
          dias_restantes: 0,
        }),
        aluguel({
          id: "a4",
          slug: "d",
          nome: "Dono",
          status: "encerrado",
          encerrado_em: "2026-01-09T12:00:00.000Z",
        }),
        aluguel({ id: "a5", slug: "u", nome: "Ultimo", dias_restantes: 1 }),
      ]),
    });
    await aba("Alugados");
    for (const texto of [
      "Faltam 2 dias",
      "Último dia",
      "Expirou em 08/01/2026",
      "Começa em 20/01/2026",
      "Comprado em 09/01/2026",
    ])
      expect(await screen.findByText(texto)).toBeOnTheScreen();
    expect(screen.getAllByText("Vence em 12/01/2026 às 00:00")).toHaveLength(2);
    const jogar = (nome: string) => screen.getByRole("button", { name: `Jogar ${nome}` });
    expect(jogar("Noite sem Lua")).toBeEnabled();
    for (const nome of ["Reino de Quartzo", "Cedo", "Dono"]) expect(jogar(nome)).toBeDisabled();
    const renovar = screen.getAllByRole("button", { name: /^Renovar / });
    expect(renovar.map((b) => b.props.accessibilityLabel as string)).toEqual([
      "Renovar Cedo",
      "Renovar Noite sem Lua",
      "Renovar Ultimo",
    ]);
    expect(screen.getByRole("button", { name: "Alugar Reino de Quartzo de novo" })).toBeEnabled();
  });

  test("Renovar abre o painel ali mesmo; com a renovação no carrinho, leva a ele", async () => {
    const api = await abrirBiblioteca({
      "GET /games/noite-sem-lua": ok({
        ...DETALHE,
        id: 20,
        slug: "noite-sem-lua",
        aluguel_atual: { id: "a1", status: "ativo", vence_em: "2026-01-12T03:00:00.000Z" },
      }),
      "POST /rentals/a1/renew": {
        status: 201,
        body: carrinho([
          {
            jogo_id: 20,
            slug: "noite-sem-lua",
            nome: "Noite sem Lua",
            preco: 9.9,
            preco_promocional: null,
            em_promocao: false,
            preco_vigente: 9.9,
            tipo: "aluguel",
            dias: 3,
            inicio: null,
            ultimo_dia: "2026-01-14",
            renovacao_de: "a1",
          },
        ]),
      },
    });
    await aba("Alugados");
    await fireEvent.press(await screen.findByRole("button", { name: "Renovar Noite sem Lua" }));
    await fireEvent.press(await screen.findByRole("radio", { name: /^3 dias — / }));
    await fireEvent.press(screen.getByRole("button", { name: "Renovar" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Ver carrinho" }));
    expect(api.de("POST /rentals/a1/renew")).toHaveLength(1);
    await waitFor(() => expect(screen).toHavePathname("/carrinho"));
  });

  test("o relógio andou: puxar e voltar à aba mostram o status novo", async () => {
    let lista = [aluguel()];
    const api = await abrirBiblioteca({ "GET /rentals": () => ok(lista) });
    await aba("Alugados");
    await screen.findByText("Faltam 2 dias");
    lista = [aluguel({ dias_restantes: 1 })];
    await puxar();
    expect(await screen.findByText("Último dia")).toBeOnTheScreen();
    await act(() => router.navigate("/inicio"));
    lista = [aluguel({ status: "expirado", dias_restantes: 0 })];
    const antes = api.de("GET /rentals").length;
    await act(() => router.navigate("/biblioteca"));
    expect(await screen.findByText("Expirou em 12/01/2026")).toBeOnTheScreen();
    expect(api.de("GET /rentals")).toHaveLength(antes + 1);
  });

  test("enquanto carrega não parece vazia; vazia leva aos jogos; erro deixa tentar de novo", async () => {
    const espera = pendente(ok([]));
    let livro: Rota = problema(500, "x");
    await abrirBiblioteca({ "GET /rentals": espera.rota, "GET /library": () => livro as never });
    expect(await screen.findByText("Não foi possível carregar a biblioteca.")).toBeOnTheScreen();
    livro = ok({ ...BIBLIOTECA, comprados: [] });
    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Você ainda não tem jogos")).toBeOnTheScreen();
    await aba("Alugados");
    expect(screen.getByText("Carregando...")).toBeOnTheScreen();
    expect(screen.queryByText("Você ainda não alugou jogos")).toBeNull();
    await act(() => espera.responder());
    expect(await screen.findByText("Você ainda não alugou jogos")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Ver os jogos" })).toBeOnTheScreen();
  });

  test("puxar sem conexão mantém a lista e avisa", async () => {
    let r: Rota = ok(BIBLIOTECA);
    await abrirBiblioteca({ "GET /library": () => r as never });
    await screen.findByRole("link", { name: "Torres de Cristal" });
    r = semRede();
    await puxar();
    expect(await screen.findByText(/^Não foi possível falar com o servidor/)).toBeOnTheScreen();
    expect(screen.getByRole("link", { name: "Torres de Cristal" })).toBeOnTheScreen();
  });

  test("Do plano: sem assinatura, com acesso e com pagamento pendente", async () => {
    let livro = BIBLIOTECA;
    await abrirBiblioteca({ "GET /library": () => ok(livro), "GET /subscription": ok(PENDENTE) });
    await aba("Do plano");
    expect(await screen.findByText("Você não tem uma assinatura ativa")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Ver as assinaturas" })).toBeOnTheScreen();
    livro = DO_PLANO;
    await puxar();
    expect(await screen.findByRole("button", { name: "Jogar Noite sem Lua" })).toBeEnabled();
    livro = { ...DO_PLANO, do_plano: { ...DO_PLANO.do_plano, acesso: false } };
    await puxar();
    expect(
      await screen.findByText(
        "Não conseguimos cobrar a sua assinatura: Saldo insuficiente. Atualize o cartão até 14/01/2026 para não perder o acesso.",
      ),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Jogar Noite sem Lua" })).toBeDisabled();
  });

  test("Renovar usa o aluguel da linha, mesmo com o detalhe guardado de antes dele", async () => {
    await abrirBiblioteca({
      "GET /games/noite-sem-lua": ok({ ...DETALHE, id: 20, slug: "noite-sem-lua", aluguel_atual: null }),
    });
    await aba("Alugados");
    await fireEvent.press(await screen.findByRole("button", { name: "Renovar Noite sem Lua" }));
    expect(await screen.findByText("Alugado até 11/01/2026")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Renovar" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: /^Início/ })).toBeNull();
  });

  test("ao trocar de usuário, a biblioteca do anterior não aparece", async () => {
    let quem = "a";
    await abrirBiblioteca({
      "GET /auth/me": () => ok({ ...ME, sessao: { ...ME.sessao, id: quem } }),
      "GET /library": () => ok(quem === "a" ? BIBLIOTECA : { ...BIBLIOTECA, comprados: [] }),
      "POST /auth/logout": { status: 204 },
    });
    await screen.findByRole("link", { name: "Torres de Cristal" });
    await fireEvent.press(screen.getByRole("tab", { name: "Conta" }));
    await fireEvent.press(await screen.findByTestId("conta-sair"));
    quem = "b";
    await fireEvent.changeText(await screen.findByTestId("login-usuario"), "qa_user");
    await fireEvent.changeText(screen.getByTestId("login-senha"), "gamebug123");
    await fireEvent.press(screen.getByTestId("login-entrar"));
    await fireEvent.press(await screen.findByRole("tab", { name: "Biblioteca" }));
    expect(await screen.findByText("Você ainda não tem jogos")).toBeOnTheScreen();
    expect(screen.queryByRole("link", { name: "Torres de Cristal" })).toBeNull();
  });
});

test("link com uma aba que não existe abre Comprados", async () => {
  mockApi({ ...LOGIN, ...ACESSO });
  await abrir("/biblioteca?aba=toString", { logado: true });
  expect(await screen.findByRole("tab", { name: "Comprados" })).toBeSelected();
  expect(await screen.findByText("Comprado em 02/01/2026")).toBeOnTheScreen();
});
