import type { Profile } from "@gamebug/shared";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import { mockApi, pendente, problema, type Rota, semRede } from "../../test/api";
import { abrir, limpar, LOGIN, ok } from "../../test/app";
import { escolher } from "../../test/jogos";
import { historico, LINHA, perfil, PERFIL } from "../../test/perfil";
import { puxar } from "../../test/tela";

const galeria = ImagePicker.launchImageLibraryAsync as jest.Mock;
const camera = ImagePicker.launchCameraAsync as jest.Mock;
const permissao = ImagePicker.requestCameraPermissionsAsync as jest.Mock;
const FOTO = { canceled: false, assets: [{ uri: "file:///foto.jpg", width: 10, height: 10 }] };

beforeEach(async () => {
  jest.clearAllMocks();
  await limpar();
});

async function abrirPerfil(rotas: Record<string, Rota> = {}) {
  const api = mockApi({ ...LOGIN, ...PERFIL, ...rotas });
  await abrir("/perfil", { logado: true });
  await screen.findByTestId("perfil-nome");
  return api;
}
const tocar = (id: string) => fireEvent.press(screen.getByTestId(id));
const erro422 = (campo: string, mensagem: string) =>
  problema(422, "Os dados enviados são inválidos.", { errors: [{ campo, mensagem }] });

describe("dados", () => {
  test("cartão do jogador, usuário só para ler, nome, bio com contador", async () => {
    await abrirPerfil();
    expect(screen.getByText("AS")).toBeOnTheScreen();
    expect(screen.getByText("Membro desde 10/01/2026")).toBeOnTheScreen();
    expect(screen.getByText("Jogos na biblioteca")).toBeOnTheScreen();
    expect(screen.getByTestId("perfil-usuario")).toHaveTextContent("qa_user");
    expect(screen.getByTestId("perfil-nome")).toHaveDisplayValue("Ana Souza");
    await fireEvent.changeText(screen.getByTestId("perfil-bio"), "  Oi  ");
    expect(screen.getByTestId("perfil-bio-contador")).toHaveTextContent("2/160");
  });

  test("salvar envia nome e bio, atualiza o cartão e avisa", async () => {
    const api = await abrirPerfil({
      "PATCH /profile": ok(perfil({ nome_exibicao: "Bia", bio: "Nova" })),
    });
    await fireEvent.changeText(screen.getByTestId("perfil-nome"), "Bia");
    await fireEvent.changeText(screen.getByTestId("perfil-bio"), "Nova");
    await tocar("perfil-salvar");
    expect(await screen.findByText("Perfil atualizado.")).toBeOnTheScreen();
    expect(screen.getByText("Bia")).toBeOnTheScreen();
    expect(api.de("PATCH /profile").map((p) => p.body)).toEqual([{ nome_exibicao: "Bia", bio: "Nova" }]);
    expect(api.de("GET /auth/me").length).toBeGreaterThan(1);
  });

  test("422 aparece no campo; sem resposta vira aviso e mantém o que foi digitado", async () => {
    let r: Rota = erro422("nome_exibicao", "O nome de exibição precisa ter de 2 a 40 caracteres.");
    await abrirPerfil({ "PATCH /profile": () => r as never });
    await fireEvent.changeText(screen.getByTestId("perfil-nome"), "B");
    await tocar("perfil-salvar");
    expect(await screen.findByTestId("perfil-nome-erro")).toHaveTextContent(/2 a 40/);
    r = semRede();
    await tocar("perfil-salvar");
    expect(await screen.findByText(/^Não foi possível falar com o servidor/)).toBeOnTheScreen();
    expect(screen.getByTestId("perfil-nome")).toHaveDisplayValue("B");
  });

  test("puxar traz o nome mudado fora do app, sem apagar o que está sendo editado", async () => {
    let atual = perfil();
    await abrirPerfil({ "GET /profile": () => ok(atual) });
    await fireEvent.changeText(screen.getByTestId("perfil-bio"), "rascunho");
    atual = perfil({ nome_exibicao: "Outro Nome" });
    await puxar();
    await waitFor(() => expect(screen.getByTestId("perfil-nome")).toHaveDisplayValue("Outro Nome"));
    expect(screen.getByTestId("perfil-bio")).toHaveDisplayValue("rascunho");
  });
});

describe("preferências", () => {
  test.each([
    ["perfil-ofertas", "ofertas_email", true],
    ["perfil-avisos", "avisos", false],
    ["perfil-esconder-18", "esconder_18", true],
    ["perfil-publico", "perfil_publico", true],
  ] as const)("%s grava %s na hora", async (id, chave, valor) => {
    const novo = perfil({ preferencias: { ...perfil().preferencias, [chave]: valor } });
    const api = await abrirPerfil({ "PATCH /profile": ok(novo) });
    await fireEvent(screen.getByTestId(id), "valueChange", valor);
    await waitFor(() =>
      expect(api.de("PATCH /profile").map((p) => p.body)).toEqual([{ preferencias: { [chave]: valor } }]),
    );
    await waitFor(() => expect(screen.getByTestId(id).props.on).toBe(valor));
    expect(screen.queryByText("Salvo") !== null).toBe(id === "perfil-publico");
  });

  test("falhou: volta ao estado salvo e avisa", async () => {
    const lenta = pendente(problema(500, "x"));
    await abrirPerfil({ "PATCH /profile": lenta.rota });
    await fireEvent(screen.getByTestId("perfil-avisos"), "valueChange", false);
    expect(screen.getByTestId("perfil-avisos").props.on).toBe(false);
    await act(() => lenta.responder());
    expect(await screen.findByText("Não foi possível salvar a preferência.")).toBeOnTheScreen();
    expect(screen.getByTestId("perfil-avisos").props.on).toBe(true);
  });
});

describe("foto", () => {
  /** Perfil cuja foto muda como no servidor. */
  function comFoto(inicial: boolean) {
    const s = { tem: inicial };
    const atual = (): Profile => perfil({ tem_avatar: s.tem });
    return {
      "GET /profile": () => ok(atual()),
      "GET /profile/avatar": { status: 200, body: "x", headers: { "Content-Type": "image/webp" } },
      "POST /profile/avatar": () => {
        s.tem = true;
        return ok(atual());
      },
      "DELETE /profile/avatar": () => {
        s.tem = false;
        return { status: 204 };
      },
    } satisfies Record<string, Rota>;
  }

  test("da galeria: envia o arquivo e mostra a foto; remover volta às iniciais", async () => {
    galeria.mockResolvedValue(FOTO);
    const api = await abrirPerfil(comFoto(false));
    await tocar("perfil-foto-galeria");
    const imagens = await screen.findAllByLabelText("Foto de perfil");
    expect(imagens[0]!.props.source).toEqual({ uri: expect.stringMatching(/^data:image\/webp;base64,/) });
    const [envio] = api.de("POST /profile/avatar");
    expect(envio!.body).toBeInstanceOf(FormData);
    expect(envio!.headers).not.toHaveProperty("Content-Type");
    expect(permissao).not.toHaveBeenCalled();
    await tocar("perfil-foto-remover");
    await waitFor(() => expect(screen.queryByLabelText("Foto de perfil")).toBeNull());
    expect(screen.queryByTestId("perfil-foto-remover")).toBeNull();
  });

  test("fechar a galeria sem escolher não envia nada", async () => {
    galeria.mockResolvedValue({ canceled: true, assets: null });
    const api = await abrirPerfil();
    await tocar("perfil-foto-galeria");
    expect(api.de("POST /profile/avatar")).toHaveLength(0);
    expect(screen.getByTestId("perfil-foto-galeria")).toBeEnabled();
  });

  test("câmera negada: explica e não abre; permitida: envia", async () => {
    permissao.mockResolvedValueOnce({ granted: false }).mockResolvedValueOnce({ granted: true });
    camera.mockResolvedValue(FOTO);
    const api = await abrirPerfil(comFoto(false));
    await tocar("perfil-foto-camera");
    expect(await screen.findByText(/^Sem permissão para usar a câmera/)).toBeOnTheScreen();
    expect(camera).not.toHaveBeenCalled();
    await tocar("perfil-foto-camera");
    await waitFor(() => expect(api.de("POST /profile/avatar")).toHaveLength(1));
    expect(screen.queryByText(/^Sem permissão para usar a câmera/)).toBeNull();
  });

  test.each([
    [erro422("arquivo", "A imagem deve ter no máximo 1 MB."), "A imagem deve ter no máximo 1 MB."],
    [{ status: 413 }, "O arquivo passa do limite de envio (10 MB)."],
  ])("recusada: mostra o motivo e mantém a foto anterior (%#)", async (falha, texto) => {
    galeria.mockResolvedValue(FOTO);
    await abrirPerfil({ ...comFoto(true), "POST /profile/avatar": falha });
    await screen.findAllByLabelText("Foto de perfil");
    await tocar("perfil-foto-galeria");
    expect(await screen.findByText(texto)).toBeOnTheScreen();
    expect(screen.getAllByLabelText("Foto de perfil").length).toBeGreaterThan(0);
  });
});

describe("histórico", () => {
  test("linhas, ordem e páginas", async () => {
    const DESEJO = {
      ...LINHA,
      tipo: "lista_desejos" as const,
      numero: null,
      valor: null,
      status: null,
      descricao: "Adicionou Noite sem Lua",
    };
    const api = await abrirPerfil({
      "GET /profile/history?pagina=1&ordem=data&direcao=desc": ok(
        historico([LINHA], { total: 11, total_paginas: 2 }),
      ),
      "GET /profile/history?pagina=2&ordem=data&direcao=desc": ok(
        historico([DESEJO], { pagina: 2, total: 11, total_paginas: 2 }),
      ),
      "GET /profile/history?pagina=1&ordem=valor&direcao=asc": ok(historico([LINHA])),
    });
    expect(await screen.findByText("GB-0002")).toBeOnTheScreen();
    expect(screen.getByText("Pago")).toBeOnTheScreen();
    expect(screen.getByTestId("historico-anterior")).toBeDisabled();
    expect(screen.getByTestId("historico-pagina")).toHaveTextContent("Página 1 de 2");
    await tocar("historico-proxima");
    expect(await screen.findByText("Adicionou Noite sem Lua")).toBeOnTheScreen();
    expect(screen.getByTestId("historico-proxima")).toBeDisabled();
    await escolher("Ordenar por", "Valor (menor)");
    await waitFor(() =>
      expect(api.de("GET /profile/history?pagina=1&ordem=valor&direcao=asc")).toHaveLength(1),
    );
    expect(await screen.findByText("Página 1 de 1")).toBeOnTheScreen();
  });

  test("vazio e falha com nova tentativa", async () => {
    let r: Rota = problema(500, "x");
    await abrirPerfil({ "GET /profile/history?pagina=1&ordem=data&direcao=desc": () => r as never });
    expect(await screen.findByText("Não foi possível carregar o histórico.")).toBeOnTheScreen();
    r = ok(historico([]));
    await fireEvent.press(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("Nada por aqui ainda.")).toBeOnTheScreen();
  });
});

test("a Conta leva ao perfil", async () => {
  mockApi({ ...LOGIN, ...PERFIL });
  await abrir("/conta", { logado: true });
  await fireEvent.press(await screen.findByTestId("conta-perfil"));
  expect(await screen.findByTestId("perfil-nome")).toBeOnTheScreen();
});

test("sem login, o perfil leva ao login", async () => {
  mockApi(LOGIN);
  await abrir("/perfil");
  await waitFor(() => expect(screen).toHavePathname("/login"));
});
