import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { mockApi, problema, semRede } from "../../test/api";
import { abrir, limpar, LOGIN, ok, SERVIDOR, SESSAO } from "../../test/app";
import { sessionStore } from "../auth/session-store";

beforeEach(limpar);

async function preencher(usuario: string, senha: string) {
  await fireEvent.changeText(await screen.findByTestId("login-usuario"), usuario);
  await fireEvent.changeText(screen.getByTestId("login-senha"), senha);
}
const entrar = () => fireEvent.press(screen.getByTestId("login-entrar"));

describe("tela Login", () => {
  test("entra, guarda a sessão e as flags, e vai para o Início", async () => {
    const { de } = mockApi(LOGIN);
    await abrir();
    await preencher("qa_user", "gamebug123");
    await entrar();
    expect(await screen.findByText("Olá, qa_user!")).toBeOnTheScreen();
    expect(de("POST /auth/login")[0]!.body).toEqual({ usuario: "qa_user", senha: "gamebug123" });
    expect(await sessionStore.ler(SERVIDOR)).toEqual(SESSAO);
    expect(await AsyncStorage.getItem("gb_apresentacao")).toBe('{"nonce":"n","tokens":[]}');
  });

  test("campos vazios: mensagens e nenhum pedido", async () => {
    const { pedidos } = mockApi({});
    await abrir();
    await screen.findByTestId("login-entrar");
    await entrar();
    expect(await screen.findByTestId("login-usuario-erro")).toHaveTextContent("Informe o usuário ou e-mail.");
    expect(screen.getByTestId("login-senha-erro")).toHaveTextContent("Informe a senha.");
    expect(pedidos).toHaveLength(0);
  });

  test("o usuário vai exatamente como digitado, com a seed das opções de teste", async () => {
    const { de } = mockApi({ "POST /auth/login": problema(401, "Usuário ou senha inválidos.") });
    await abrir();
    await preencher(" chaos_user", "x");
    expect(screen.queryByTestId("login-seed")).toBeNull();
    await fireEvent.press(screen.getByTestId("login-opcoes"));
    await fireEvent.changeText(screen.getByTestId("login-seed"), "suite-01");
    await entrar();
    expect(await screen.findByTestId("login-erro")).toHaveTextContent("Usuário ou senha inválidos.");
    expect(de("POST /auth/login")[0]!.body).toEqual({ usuario: " chaos_user", senha: "x", seed: "suite-01" });
  });

  test.each([
    [problema(403, "Confirme seu e-mail antes de entrar."), "Confirme seu e-mail antes de entrar."],
    [semRede(), "Não foi possível falar com o servidor. Verifique sua conexão e tente de novo."],
    [
      problema(422, "Os dados enviados são inválidos.", {
        errors: [{ campo: "seed", mensagem: "Seed ruim." }],
      }),
      "Seed ruim.",
    ],
  ])("erro do servidor %#", async (resposta, texto) => {
    mockApi({ "POST /auth/login": resposta });
    await abrir();
    await preencher("ana@exemplo.test", "segredo123");
    await entrar();
    expect(await screen.findByRole("alert")).toHaveTextContent(texto);
  });

  test("mostra o aviso de treino, os usuários de teste, a senha e os atalhos", async () => {
    mockApi({});
    await abrir();
    const bloco = await screen.findByTestId("login-usuarios-teste");
    expect(bloco).toHaveTextContent(/qa_user, auth_bug_user.*chaos_user/);
    expect(bloco).toHaveTextContent(/gamebug123/);
    expect(
      screen.getByText(
        "Ambiente de treino para QA: jogos, pagamentos e dados fictícios. Não use dados reais.",
      ),
    ).toBeOnTheScreen();
    for (const [nome, rota] of [
      ["Criar conta", "/cadastro"],
      ["Esqueci minha senha", "/esqueci-senha"],
      ["Caixa de e-mail", "/inbox"],
      ["Servidor", "/servidor"],
    ] as const) {
      await fireEvent.press(await screen.findByRole("button", { name: nome }));
      await waitFor(() => expect(screen).toHavePathname(rota));
      await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));
      await waitFor(() => expect(screen).toHavePathname("/login"));
    }
  });

  test("falha depois do login (sem /auth/me) não deixa meia sessão guardada", async () => {
    mockApi({ ...LOGIN, "GET /auth/me": semRede() });
    await abrir();
    await preencher("qa_user", "gamebug123");
    await entrar();
    expect(await screen.findByTestId("login-erro")).toBeOnTheScreen();
    expect(await sessionStore.ler(SERVIDOR)).toBeNull();
  });
});

describe("abertura com sessão guardada", () => {
  test("continua logado", async () => {
    const { de } = mockApi({ "GET /auth/me": LOGIN["GET /auth/me"] });
    await abrir("/", { logado: true });
    expect(await screen.findByText("Olá, qa_user!")).toBeOnTheScreen();
    expect(de("POST /auth/login")).toHaveLength(0);
  });

  test("sem conexão: avisa, mantém a sessão e tenta de novo", async () => {
    let rede = false;
    mockApi({
      "GET /auth/me": () => (rede ? ok((LOGIN["GET /auth/me"] as { body: unknown }).body) : semRede()),
    });
    await abrir("/", { logado: true });
    expect(await screen.findByRole("alert")).toHaveTextContent(/Não foi possível falar com o servidor/);
    expect(await sessionStore.ler(SERVIDOR)).toEqual(SESSAO);
    rede = true;
    await fireEvent.press(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("Olá, qa_user!")).toBeOnTheScreen();
  });

  test("sessão encerrada: login com o aviso anunciado", async () => {
    const vencida = problema(401, "Sessão expirada ou inválida.");
    mockApi({ "GET /auth/me": vencida, "POST /auth/refresh": vencida });
    await abrir("/", { logado: true });
    expect(await screen.findByRole("alert")).toHaveTextContent("Sua sessão expirou. Entre novamente.");
    expect(screen).toHavePathname("/login");
    expect(await sessionStore.ler(SERVIDOR)).toBeNull();
  });

  test("servidor morto na abertura: dá para trocar de servidor; Voltar mantém a sessão", async () => {
    mockApi({ "GET /auth/me": semRede() });
    await abrir("/", { logado: true });
    await fireEvent.press(await screen.findByRole("button", { name: "Servidor" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Voltar" }));
    expect(await screen.findByRole("button", { name: "Tentar de novo" })).toBeOnTheScreen();
    expect(await sessionStore.ler(SERVIDOR)).toEqual(SESSAO);
    await fireEvent.press(screen.getByRole("button", { name: "Servidor" }));
    await fireEvent.changeText(await screen.findByTestId("servidor-endereco"), "http://novo.test");
    await fireEvent.press(screen.getByTestId("servidor-continuar"));
    await waitFor(() => expect(screen).toHavePathname("/login"));
    expect(await screen.findByTestId("login-entrar")).toBeOnTheScreen();
    expect(await sessionStore.ler(SERVIDOR)).toBeNull();
  });

  test("servidor morto na abertura: guardar o mesmo endereço tenta de novo", async () => {
    let rede = false;
    mockApi({ "GET /auth/me": () => (rede ? LOGIN["GET /auth/me"] : semRede()) });
    await abrir("/", { logado: true });
    await fireEvent.press(await screen.findByRole("button", { name: "Servidor" }));
    rede = true;
    await fireEvent.press(await screen.findByTestId("servidor-continuar"));
    expect(await screen.findByText("Olá, qa_user!")).toBeOnTheScreen();
  });
});
