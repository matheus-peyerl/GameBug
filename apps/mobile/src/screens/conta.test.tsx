import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { mockApi, semRede } from "../../test/api";
import { abrir, limpar, LOGIN, ME, ok, SERVIDOR } from "../../test/app";
import { sessionStore } from "../auth/session-store";

beforeEach(limpar);
const ME_OK = { "GET /auth/me": LOGIN["GET /auth/me"] };

async function irParaConta() {
  await abrir("/", { logado: true });
  await screen.findByText("Olá, qa_user!");
  await fireEvent.press(screen.getByRole("tab", { name: /Conta/ }));
  await screen.findByTestId("conta-sair");
}

describe("aba Conta", () => {
  test("mostra os dados da sessão em Brasília; sem seed, sem a linha", async () => {
    mockApi(ME_OK);
    await irParaConta();
    expect(screen.getByTestId("conta-usuario")).toHaveTextContent("qa_user");
    expect(screen.getByText(/10\/01\/2026,? 09:00/)).toBeOnTheScreen();
    expect(screen.getByText(/10\/01\/2026,? 11:00/)).toBeOnTheScreen();
    expect(screen.queryByTestId("conta-seed")).toBeNull();
  });

  test("com seed, mostra a seed", async () => {
    mockApi({ "GET /auth/me": ok({ ...ME, sessao: { ...ME.sessao, seed: "suite-01" } }) });
    await irParaConta();
    expect(screen.getByTestId("conta-seed")).toHaveTextContent("suite-01");
  });

  test.each([
    ["204", { status: 204 }],
    ["servidor fora", semRede()],
  ])("Sair (%s): encerra no servidor, apaga do aparelho e volta ao login sem aviso", async (_, resposta) => {
    const { de } = mockApi({ ...ME_OK, "POST /auth/logout": resposta });
    await irParaConta();
    await fireEvent.press(screen.getByTestId("conta-sair"));
    await waitFor(() => expect(screen).toHavePathname("/login"));
    expect(screen.queryByRole("alert")).toBeNull();
    await waitFor(() => expect(de("POST /auth/logout")).toHaveLength(1));
    expect(de("POST /auth/logout")[0]!.body).toEqual({ refresh_token: "renova-1" });
    expect(await sessionStore.ler(SERVIDOR)).toBeNull();
    expect(await AsyncStorage.getItem("gb_apresentacao")).toBeNull();
  });

  test("trocar de servidor apaga a sessão e não manda o token para o novo", async () => {
    const { pedidos } = mockApi(ME_OK);
    await irParaConta();
    await fireEvent.press(screen.getByTestId("conta-servidor"));
    await fireEvent.changeText(await screen.findByTestId("servidor-endereco"), "http://outro.test");
    await fireEvent.press(screen.getByTestId("servidor-continuar"));
    await waitFor(() => expect(screen).toHavePathname("/login"));
    expect(await sessionStore.ler(SERVIDOR)).toBeNull();
    expect(pedidos.filter((p) => p.url.startsWith("http://outro.test"))).toHaveLength(0);
  });

  test("guardar o mesmo servidor mantém o login", async () => {
    mockApi(ME_OK);
    await irParaConta();
    await fireEvent.press(screen.getByTestId("conta-servidor"));
    await fireEvent.press(await screen.findByTestId("servidor-continuar"));
    expect(await screen.findByText("Olá, qa_user!")).toBeOnTheScreen();
  });

  test("Sobre: aviso de treino, versão e servidor", async () => {
    mockApi(ME_OK);
    await irParaConta();
    await fireEvent.press(screen.getByTestId("conta-sobre"));
    expect(await screen.findByText(/Ambiente de treino para QA/)).toBeOnTheScreen();
    expect(screen.getByText(/0\.1\.0/)).toBeOnTheScreen();
    expect(screen.getByText(/10\.0\.2\.2:8180/)).toBeOnTheScreen();
  });
});
