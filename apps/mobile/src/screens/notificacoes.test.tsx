import type { AppNotification } from "@gamebug/shared";
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react-native";
import * as Notifications from "expo-notifications";
import { Linking } from "react-native";
import { canal, mockApi, pendente, type Rota, semRede } from "../../test/api";
import { abrir, limpar, LOGIN, ME, ok } from "../../test/app";
import { ACESSO } from "../../test/biblioteca";
import { aviso, evento } from "../../test/notificacoes";
import { segundoPlano } from "../../test/tela";
import { VARIANTES } from "../presentation/ids";

const permissao = Notifications.getPermissionsAsync as jest.Mock;
const pedir = Notifications.requestPermissionsAsync as jest.Mock;
const naBarra = Notifications.scheduleNotificationAsync as jest.Mock;

beforeEach(async () => {
  jest.clearAllMocks();
  permissao.mockResolvedValue({ granted: false, canAskAgain: true });
  pedir.mockResolvedValue({ granted: false, canAskAgain: true });
  await limpar();
});
afterEach(() => jest.useRealTimers());

const lista = (...itens: AppNotification[]) => ok({ itens, nao_lidas: itens.filter((i) => !i.lida).length });

async function abrirCom(rota: string, rotas: Record<string, Rota> = {}, variantes: string[] = []) {
  const c = canal();
  const api = mockApi({ ...LOGIN, "GET /notifications/stream": c.resposta, ...rotas });
  await abrir(rota, { logado: true, variantes });
  await waitFor(() => expect(api.de("GET /notifications/stream").length).toBeGreaterThan(0));
  return { api, c };
}
const chegar = (c: ReturnType<typeof canal>, texto: string) =>
  act(async () => {
    c.enviar(texto);
    await Promise.resolve();
  });
const noTopo = () => screen.queryAllByTestId("aviso-topo");

describe("ao vivo", () => {
  test("o que chega aparece no topo, conta como não lida e some em 6 s", async () => {
    const { c, api } = await abrirCom("/conta", { "GET /notifications": lista() });
    expect(api.de("GET /notifications/stream")[0]!.headers).toMatchObject({
      Accept: "text/event-stream",
      Authorization: "Bearer acesso-1",
    });
    expect(await screen.findByRole("button", { name: "Notificações" })).toBeOnTheScreen();
    await chegar(c, evento(1));
    expect(await screen.findByText("Pedido GB-0001 confirmado")).toBeOnTheScreen();
    expect(await screen.findByRole("button", { name: "Notificações, 1 não lida" })).toBeOnTheScreen();
    expect(naBarra).not.toHaveBeenCalled();
    await waitFor(() => expect(noTopo()).toHaveLength(0), { timeout: 8000, interval: 500 });
  });

  test("no máximo 3, o mais antigo sai; Fechar tira na hora; repetida não reaparece", async () => {
    const { c } = await abrirCom("/inicio", { "GET /notifications": lista() });
    for (const n of [1, 2, 3, 4]) await chegar(c, evento(n));
    await waitFor(() => expect(noTopo()).toHaveLength(3));
    expect(screen.queryByText("Pedido GB-0001 confirmado")).toBeNull();
    await fireEvent.press(within(noTopo()[0]!).getByRole("button", { name: "Fechar" }));
    expect(noTopo()).toHaveLength(2);
    await chegar(c, evento(2));
    expect(noTopo()).toHaveLength(2);
  });

  test("com a permissão, vai também para a barra do Android", async () => {
    permissao.mockResolvedValue({ granted: true, canAskAgain: true });
    const { c } = await abrirCom("/inicio");
    await chegar(c, evento(1));
    await waitFor(() => expect(naBarra).toHaveBeenCalledTimes(1));
    expect(naBarra.mock.calls[0][0].content).toMatchObject({
      title: "Pedido GB-0001 confirmado",
      body: "Seu pagamento foi aprovado.",
    });
  });

  test("o canal caiu: reabre de onde parou e mostra só o que nasceu nesse meio-tempo", async () => {
    const segundo = canal();
    const c = canal();
    let aberturas = 0;
    let atual = lista();
    const { api } = await abrirCom("/inicio", {
      "GET /notifications": () => atual,
      "GET /notifications/stream": () => (aberturas++ === 0 ? c.resposta : segundo.resposta),
    });
    await chegar(c, evento(1));
    expect(await screen.findByText("Pedido GB-0001 confirmado")).toBeOnTheScreen();
    atual = lista(aviso(2), aviso(1));
    await act(() => c.fechar());
    await waitFor(() => expect(api.de("GET /notifications/stream")).toHaveLength(2), { timeout: 8000 });
    expect(api.de("GET /notifications/stream")[1]!.headers).toMatchObject({ "Last-Event-ID": "1" });
    expect(await screen.findByText("Pedido GB-0002 confirmado")).toBeOnTheScreen();
    await chegar(segundo, evento(2));
    expect(screen.getAllByText("Pedido GB-0002 confirmado")).toHaveLength(1);
  }, 30_000);

  test("em segundo plano o canal fecha; ao voltar, reabre", async () => {
    const estado = segundoPlano();
    const { api, c } = await abrirCom("/inicio");
    await estado("background");
    await waitFor(() => expect(c.cancelado()).toBe(true));
    expect(api.de("GET /notifications/stream")).toHaveLength(1);
    await estado("active");
    await waitFor(() => expect(api.de("GET /notifications/stream")).toHaveLength(2));
  });

  test("o que chegou em segundo plano aparece no topo, mesmo se a lista for relida antes de o canal reabrir", async () => {
    const estado = segundoPlano();
    const segundo = canal();
    const c = canal();
    const reabertura = pendente(segundo.resposta);
    let aberturas = 0;
    let atual = lista(aviso(1));
    await abrirCom("/conta", {
      "GET /notifications": () => atual,
      "GET /notifications/stream": () => (aberturas++ === 0 ? c.resposta : reabertura.rota()),
    });
    await screen.findByText("Notificações (1)");
    await estado("background");
    await waitFor(() => expect(c.cancelado()).toBe(true));
    atual = lista(aviso(2), aviso(1));
    await estado("active");
    expect(await screen.findByText("Notificações (2)")).toBeOnTheScreen();
    expect(noTopo()).toHaveLength(0);
    await act(() => reabertura.responder());
    expect(await screen.findByText("Pedido GB-0002 confirmado")).toBeOnTheScreen();
    expect(noTopo()).toHaveLength(1);
  });

  test("tocar num aviso da barra com o app fechado abre a tela e marca como lida", async () => {
    (Notifications.getLastNotificationResponse as jest.Mock).mockReturnValueOnce({
      notification: {
        request: { content: { data: { id: "n1", link: "/biblioteca?aba=alugados", sessao: ME.sessao.id } } },
      },
    });
    const { api } = await abrirCom("/", {
      ...ACESSO,
      "GET /notifications": lista(aviso(1)),
      "POST /notifications/n1/read": { status: 204 },
    });
    await waitFor(() => expect(screen).toHavePathname("/biblioteca"));
    expect(await screen.findByRole("tab", { name: "Alugados" })).toBeSelected();
    expect(api.de("POST /notifications/n1/read")).toHaveLength(1);
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
  });

  test("sem sessão, os avisos da anterior saem da barra", async () => {
    mockApi(LOGIN);
    await abrir("/login");
    await waitFor(() => expect(Notifications.dismissAllNotificationsAsync).toHaveBeenCalled());
  });

  test("com a sessão guardada, a barra fica como está", async () => {
    await abrirCom("/inicio");
    expect(Notifications.dismissAllNotificationsAsync).not.toHaveBeenCalled();
  });

  test("a manutenção programada interrompe o leitor de tela; as outras esperam a vez", async () => {
    const { c } = await abrirCom("/inicio");
    await chegar(c, evento(1));
    await chegar(c, evento(2, aviso(2, { tipo: "manutencao_programada" })));
    await waitFor(() => expect(noTopo()).toHaveLength(2));
    const jeito = (t: string) => screen.getByText(t).parent!.props.accessibilityLiveRegion as string;
    expect(jeito("Pedido GB-0001 confirmado")).toBe("polite");
    expect(jeito("Pedido GB-0002 confirmado")).toBe("assertive");
  });

  test("ao sair, o canal da sessão fecha e os avisos somem", async () => {
    const { c } = await abrirCom("/conta", { "POST /auth/logout": { status: 204 } });
    await chegar(c, evento(1));
    await waitFor(() => expect(noTopo()).toHaveLength(1));
    await fireEvent.press(screen.getByTestId("conta-sair"));
    await waitFor(() => expect(c.cancelado()).toBe(true));
    expect(noTopo()).toHaveLength(0);
    expect(Notifications.dismissAllNotificationsAsync).toHaveBeenCalled();
  });
});

describe("central", () => {
  test("há quanto tempo, pelo relógio da sessão; marcar todas zera o contador", async () => {
    const { api } = await abrirCom("/notificacoes", {
      "GET /notifications": lista(aviso(1), aviso(2, { lida: true })),
      "POST /notifications/read-all": { status: 204 },
    });
    expect(await screen.findAllByText("há 5 minutos")).toHaveLength(2);
    expect(screen.getByTestId("notificacoes-contador")).toHaveTextContent("1 não lida");
    await fireEvent.press(screen.getByTestId("notificacoes-marcar-todas"));
    await waitFor(() => expect(screen.queryByTestId("notificacoes-contador")).toBeNull());
    expect(api.de("POST /notifications/read-all")).toHaveLength(1);
  });

  test("tocar marca como lida e abre a tela do link", async () => {
    const { api } = await abrirCom("/notificacoes", {
      ...ACESSO,
      "GET /notifications": lista(aviso(1, { link: "/biblioteca?aba=alugados" })),
      "POST /notifications/n1/read": { status: 204 },
    });
    await fireEvent.press(await screen.findByTestId("notificacao-item"));
    await waitFor(() => expect(screen).toHavePathname("/biblioteca"));
    expect(await screen.findByRole("tab", { name: "Alugados" })).toBeSelected();
    expect(api.de("POST /notifications/n1/read")).toHaveLength(1);
  });

  test("não deu para marcar: volta a não lida", async () => {
    await abrirCom("/notificacoes", {
      "GET /notifications": lista(aviso(1, { link: null })),
      "POST /notifications/n1/read": semRede(),
    });
    await fireEvent.press(await screen.findByTestId("notificacao-item"));
    await waitFor(() => expect(screen.getByTestId("notificacoes-contador")).toHaveTextContent("1 não lida"));
  });

  test("vazia", async () => {
    await abrirCom("/notificacoes");
    expect(await screen.findByText("Nenhuma notificação por enquanto.")).toBeOnTheScreen();
  });

  test("contador passa de 9+", async () => {
    await abrirCom("/conta", { "GET /notifications": ok({ itens: [], nao_lidas: 12 }) });
    expect(await screen.findByText("Notificações (9+)")).toBeOnTheScreen();
  });
});

describe("permissão do Android", () => {
  test("pedida só na primeira visita; negada, a lista aparece com o caminho das configurações", async () => {
    const configuracoes = jest.spyOn(Linking, "openSettings").mockResolvedValue();
    await abrirCom("/conta", { "GET /notifications": lista(aviso(1)) });
    expect(pedir).not.toHaveBeenCalled();
    await fireEvent.press(await screen.findByTestId("conta-notificacoes"));
    expect(await screen.findByText("As notificações do Android estão desligadas.")).toBeOnTheScreen();
    expect(screen.getByTestId("notificacao-item")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Abrir configurações" }));
    expect(configuracoes).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));
    await fireEvent.press(await screen.findByTestId("conta-notificacoes"));
    await screen.findByTestId("notificacao-item");
    expect(pedir).toHaveBeenCalledTimes(1);
  });

  test("concedida: sem aviso", async () => {
    pedir.mockResolvedValue({ granted: true, canAskAgain: true });
    await abrirCom("/notificacoes", { "GET /notifications": lista(aviso(1)) });
    expect(await screen.findByTestId("notificacao-item")).toBeOnTheScreen();
    expect(screen.queryByText("As notificações do Android estão desligadas.")).toBeNull();
  });

  test("variação `permissao`: negada, a lista não chega; concedida, chega", async () => {
    const estado = segundoPlano();
    await abrirCom("/notificacoes", { "GET /notifications": lista(aviso(1)) }, [VARIANTES.permissao]);
    await waitFor(() => expect(pedir).toHaveBeenCalled());
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByText("Carregando...")).toBeOnTheScreen();
    expect(screen.queryByTestId("notificacao-item")).toBeNull();
    permissao.mockResolvedValue({ granted: true, canAskAgain: true });
    await estado("background");
    await estado("active");
    expect(await screen.findByTestId("notificacao-item")).toBeOnTheScreen();
  });
});

test("trocar de usuário não mistura as notificações", async () => {
  let quem = "a";
  const { c } = await abrirCom("/conta", {
    "GET /auth/me": () => ok({ ...ME, sessao: { ...ME.sessao, id: quem } }),
    "GET /notifications": () => (quem === "a" ? lista(aviso(1)) : lista()),
    "POST /auth/logout": { status: 204 },
  });
  await screen.findByText("Notificações (1)");
  await fireEvent.press(screen.getByTestId("conta-sair"));
  await waitFor(() => expect(c.cancelado()).toBe(true));
  quem = "b";
  await fireEvent.changeText(await screen.findByTestId("login-usuario"), "qa_user");
  await fireEvent.changeText(screen.getByTestId("login-senha"), "gamebug123");
  await fireEvent.press(screen.getByTestId("login-entrar"));
  await fireEvent.press(await screen.findByRole("tab", { name: "Conta" }));
  expect(await screen.findByText("Notificações")).toBeOnTheScreen();
  expect(screen.queryByText("Notificações (1)")).toBeNull();
});
