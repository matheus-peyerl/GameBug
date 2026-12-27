import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { mockApi, pendente, problema, type Rota } from "../../test/api";
import { abrir, limpar, LOGIN, ok } from "../../test/app";
import { CATALOGO, escolher, jogo, jogosDaLista, pagina, puxar, rolar } from "../../test/jogos";
import { VARIANTES } from "../presentation/ids";

beforeEach(limpar);
afterEach(() => jest.useRealTimers());

const contar = (n: number) => waitFor(() => expect(jogosDaLista()).toHaveLength(n));
async function abrirJogos(rotas: Record<string, Rota> = {}, variantes: string[] = []) {
  const api = mockApi({ ...LOGIN, ...CATALOGO, ...rotas });
  await abrir("/jogos", { logado: true, variantes });
  await screen.findByText(/jogos? encontrados?$/);
  return api;
}

describe("catálogo", () => {
  test("12 por vez, sem pedir a mesma página duas vezes, até o fim da lista", async () => {
    const segunda = pendente(ok(pagina(2)));
    const api = await abrirJogos({ "GET /games?pagina=2": segunda.rota });
    expect(screen.getByText("40 jogos encontrados")).toBeOnTheScreen();
    await contar(12);
    expect(screen.getByRole("link", { name: "Jogo 1, Nota 4,5 de 5, R$ 79,90" })).toBeOnTheScreen();
    expect(screen.queryByText("Fim da lista")).toBeNull();
    await rolar();
    await rolar();
    await act(() => segunda.responder());
    await contar(24);
    expect(api.de("GET /games?pagina=2")).toHaveLength(1);
    await rolar();
    await contar(36);
    await rolar();
    await contar(40);
    expect(await screen.findByText("Fim da lista")).toBeOnTheScreen();
    expect(new Set(jogosDaLista().map((j) => j.id)).size).toBe(40);
  });

  test("um jogo que vem em duas páginas aparece uma vez", async () => {
    const p2 = pagina(2);
    await abrirJogos({ "GET /games?pagina=2": ok({ ...p2, itens: [jogo(12), ...p2.itens.slice(1)] }) });
    await rolar();
    await contar(23);
  });

  test("a busca espera 300 ms depois da última tecla", async () => {
    const api = await abrirJogos({ "GET /games?busca=vale&pagina=1": ok(pagina(1, 1)) });
    const campo = screen.getByLabelText("Buscar jogos");
    for (const v of ["v", "va", "val", "vale"]) await fireEvent.changeText(campo, v);
    expect(await screen.findByText("1 jogo encontrado")).toBeOnTheScreen();
    expect(api.pedidos.filter((p) => p.url.includes("busca="))).toHaveLength(1);
  });

  test("filtros só valem com Aplicar; fechar descarta; limpar volta ao padrão", async () => {
    const api = await abrirJogos({
      "GET /games?genero=acao&genero=rpg&plataforma=console&preco_max=100&pagina=1": ok(pagina(1, 2)),
    });
    const abrirFiltros = async () => {
      await fireEvent.press(screen.getByRole("button", { name: "Filtros" }));
      await screen.findByRole("checkbox", { name: "Ação" });
    };
    const antes = api.pedidos.filter((p) => p.url.includes("/games?")).length;
    await abrirFiltros();
    await fireEvent.press(screen.getByRole("checkbox", { name: "Ação" }));
    await fireEvent.press(screen.getByRole("button", { name: "Fechar" }));
    expect(api.pedidos.filter((p) => p.url.includes("/games?"))).toHaveLength(antes);

    await abrirFiltros();
    expect(screen.getByRole("checkbox", { name: "Ação" })).not.toBeChecked();
    await fireEvent.press(screen.getByRole("checkbox", { name: "Ação" }));
    await fireEvent.press(screen.getByRole("checkbox", { name: "RPG" }));
    await escolher("Plataforma", "Console");
    await fireEvent(screen.getByLabelText("Preço até"), "RNCSliderValueChange", {
      nativeEvent: { value: 100 },
    });
    expect(screen.getByText("Preço até R$ 100")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Aplicar" }));
    expect(await screen.findByText("2 jogos encontrados")).toBeOnTheScreen();

    await abrirFiltros();
    await fireEvent.press(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getByText("Preço até R$ 300")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Aplicar" }));
    expect(await screen.findByText("40 jogos encontrados")).toBeOnTheScreen();
  });

  test("trocar a ordem com uma página chegando não mistura as listas", async () => {
    const lenta = pendente(ok(pagina(2)));
    const api = await abrirJogos({
      "GET /games?pagina=2": lenta.rota,
      "GET /games?ordem=nome&pagina=1": ok({ ...pagina(1, 1), itens: [jogo(99)] }),
    });
    await rolar();
    expect(api.de("GET /games?pagina=2")).toHaveLength(1);
    await escolher("Ordenar por", "Nome (A a Z)");
    await contar(1);
    await act(() => lenta.responder());
    await contar(1);
    expect(screen.getByRole("link", { name: /^Jogo 99,/ })).toBeOnTheScreen();
  });

  test("sem resultados: aviso e Limpar filtros, que limpa também a busca", async () => {
    await abrirJogos({ "GET /games?busca=zzz&pagina=1": ok(pagina(1, 0)) });
    await fireEvent.changeText(screen.getByLabelText("Buscar jogos"), "zzz");
    expect(await screen.findByText("Nenhum jogo encontrado")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Limpar filtros" }));
    await contar(12);
    expect(screen.getByLabelText("Buscar jogos")).toHaveProp("value", "");
  });

  test("Limpar filtros com busca faz um pedido só, já sem a busca", async () => {
    const api = await abrirJogos({
      "GET /games?ordem=nome&pagina=1": ok(pagina(1, 5)),
      "GET /games?busca=zzz&ordem=nome&pagina=1": ok(pagina(1, 0)),
      "GET /games?busca=zzz&pagina=1": ok(pagina(1, 0)),
    });
    await escolher("Ordenar por", "Nome (A a Z)");
    await contar(5);
    await fireEvent.changeText(screen.getByLabelText("Buscar jogos"), "zzz");
    await screen.findByText("Nenhum jogo encontrado");
    const antes = api.de("GET /games?pagina=1").length;
    await fireEvent.press(screen.getByRole("button", { name: "Limpar filtros" }));
    await contar(12);
    expect(api.de("GET /games?busca=zzz&pagina=1")).toHaveLength(0);
    expect(api.de("GET /games?pagina=1")).toHaveLength(antes + 1);
  });

  test("erro numa página mantém os jogos, e tentar de novo não repete nenhum", async () => {
    let falhar = true;
    const api = await abrirJogos({
      "GET /games?pagina=2": () => (falhar ? problema(503, "Serviço indisponível.") : ok(pagina(2))),
    });
    await rolar();
    expect(await screen.findByText("Não foi possível carregar os jogos.")).toBeOnTheScreen();
    await contar(12);
    // Rolar de novo não insiste sozinho.
    await rolar();
    expect(api.de("GET /games?pagina=2")).toHaveLength(1);
    falhar = false;
    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    await contar(24);
  });

  test("puxar volta aos 12 primeiros, sem repetir", async () => {
    const api = await abrirJogos();
    await rolar();
    await contar(24);
    await puxar();
    await contar(12);
    expect(api.de("GET /games?pagina=1")).toHaveLength(2);
  });

  test("puxar na primeira carga, sem conexão: mostra o erro, e tentar de novo carrega", async () => {
    const primeira = pendente(ok(pagina(1)));
    let vez = 0;
    let cair = true;
    mockApi({
      ...LOGIN,
      ...CATALOGO,
      "GET /games?pagina=1": () =>
        vez++ === 0 ? primeira.rota() : cair ? new TypeError("rede") : ok(pagina(1)),
    });
    await abrir("/jogos", { logado: true });
    await waitFor(() => expect(vez).toBe(1));
    await puxar();
    expect(await screen.findByText("Não foi possível carregar os jogos.")).toBeOnTheScreen();
    expect(screen.queryByText("Carregando...")).toBeNull();
    cair = false;
    await fireEvent.press(screen.getByRole("button", { name: "Tentar novamente" }));
    await contar(12);
  });

  test("puxar sem conexão mantém a lista e avisa", async () => {
    let cair = false;
    await abrirJogos({ "GET /games?pagina=1": () => (cair ? new TypeError("rede") : ok(pagina(1))) });
    cair = true;
    await puxar();
    expect(await screen.findByText(/^Não foi possível falar com o servidor/)).toBeOnTheScreen();
    await contar(12);
  });
});

test("chegar ao fim durante uma releitura pede a página seguinte quando ela termina", async () => {
  const relida = pendente(ok(pagina(1)));
  let leituras = 0;
  await abrirJogos({
    "GET /games?pagina=1": () => (leituras++ === 0 ? ok(pagina(1)) : relida.rota()),
    "GET /games?ordem=nome&pagina=1": ok({ ...pagina(1, 1), itens: [jogo(99)] }),
  });
  await contar(12);
  await escolher("Ordenar por", "Nome (A a Z)");
  await waitFor(() => expect(jogosDaLista()).toHaveLength(1));
  await escolher("Ordenar por", "Relevância");
  await waitFor(() => expect(leituras).toBe(2));
  await rolar();
  await act(() => relida.responder());
  await contar(24);
});

describe("variações do catálogo", () => {
  test("paginas: para em 24, sem aviso de fim", async () => {
    const api = await abrirJogos({}, [VARIANTES.paginas]);
    await rolar();
    await contar(24);
    await rolar();
    await act(() => {});
    expect(api.de("GET /games?pagina=3")).toHaveLength(0);
    expect(jogosDaLista()).toHaveLength(24);
    expect(screen.queryByText("Fim da lista")).toBeNull();
  });

  test("recarga: puxar mostra os 12 primeiros duas vezes", async () => {
    await abrirJogos({}, [VARIANTES.recarga]);
    await contar(12);
    await puxar();
    await contar(24);
    expect(jogosDaLista().filter((j) => j.id === 1)).toHaveLength(2);
  });
});
