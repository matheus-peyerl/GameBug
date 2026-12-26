import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { mockApi, problema, type Rota, semRede } from "../../test/api";
import { abrir, limpar, LOGIN, ok } from "../../test/app";
import { ACESSO } from "../../test/biblioteca";
import { DETALHE } from "../../test/jogos";
import { girar } from "../../test/tela";
import { VARIANTES } from "../presentation/ids";

beforeEach(async () => {
  await girar(false);
  await limpar();
});

const JOGOU = ok({ jogo: "vale-dos-ecos", iniciado_em: "2026-01-10T12:05:00.000Z" });

async function jogar(rotas: Record<string, Rota> = {}, variantes: string[] = []) {
  const api = mockApi({
    ...LOGIN,
    ...ACESSO,
    "GET /games/vale-dos-ecos": ok(DETALHE),
    "POST /library/3/play": JOGOU,
    ...rotas,
  });
  await abrir("/jogar/vale-dos-ecos", { logado: true, variantes });
  return api;
}
const pontuar = async () =>
  fireEvent.press(await screen.findByRole("button", { name: "Toque para pontuar" }));

describe("tela do jogo", () => {
  test("pede o acesso uma vez, soma um ponto por toque e vence aos 10", async () => {
    const api = await jogar();
    await screen.findByText("Jogando agora");
    expect(screen.getByRole("header", { name: "Vale dos Ecos" })).toBeOnTheScreen();
    for (let i = 0; i < 9; i++) await pontuar();
    expect(screen.getByText("Pontuação: 9")).toBeOnTheScreen();
    expect(screen.queryByText("Você venceu!")).toBeNull();
    await pontuar();
    expect(screen.getByText("Você venceu!")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Toque para pontuar" })).toBeDisabled();
    expect(api.de("POST /library/3/play")).toHaveLength(1);
  });

  test("pausado não pontua; o tempo de jogo conta", async () => {
    await jogar();
    await pontuar();
    await fireEvent.press(screen.getByRole("button", { name: "Pausar" }));
    await pontuar();
    expect(screen.getByText("Pontuação: 1")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
    await pontuar();
    expect(screen.getByText("Pontuação: 2")).toBeOnTheScreen();
    expect(screen.getByText("Tempo de jogo: 00:00")).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTimeAsync(65_000));
    expect(screen.getByText(/^Tempo de jogo: 01:0/)).toBeOnTheScreen();
  });

  test("Sair do jogo volta à biblioteca", async () => {
    await jogar();
    await fireEvent.press(await screen.findByRole("button", { name: "Sair do jogo" }));
    await waitFor(() => expect(screen).toHavePathname("/biblioteca"));
  });

  test("sem acesso: a mensagem do servidor e a volta à biblioteca", async () => {
    await jogar({ "POST /library/3/play": problema(403, "Seu aluguel expirou.") });
    expect(await screen.findByText("Seu aluguel expirou.")).toBeOnTheScreen();
    expect(screen.queryByText("Jogando agora")).toBeNull();
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Voltar à biblioteca" }));
    await waitFor(() => expect(screen).toHavePathname("/biblioteca"));
  });

  test("sem conexão ao pedir o acesso: dá para tentar de novo", async () => {
    let r: Rota = semRede();
    await jogar({ "POST /library/3/play": () => r as never });
    await screen.findByText(/^Não foi possível falar com o servidor/);
    r = JOGOU;
    await fireEvent.press(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("Jogando agora")).toBeOnTheScreen();
  });

  test("jogo inexistente", async () => {
    await jogar({ "GET /games/vale-dos-ecos": problema(404, "Jogo não encontrado.") });
    expect(await screen.findByText("Jogo não encontrado.")).toBeOnTheScreen();
  });

  test.each([
    [[], 3],
    [[VARIANTES.giroJogo], 0],
  ])("girar com as variações %j: %i pontos", async (variantes, pontos) => {
    await jogar({}, variantes);
    for (let i = 0; i < 3; i++) await pontuar();
    await girar(true);
    expect(await screen.findByText(`Pontuação: ${pontos}`)).toBeOnTheScreen();
  });
});
