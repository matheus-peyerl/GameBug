import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Linking } from "react-native";
import { mockApi, problema } from "../../test/api";
import { abrir, EMAIL, limpar, LOGIN, ok } from "../../test/app";

beforeEach(limpar);
const LISTA = `GET /inbox?to=${encodeURIComponent(EMAIL.para)}`;
const UMA = `GET /inbox/${EMAIL.id}`;
const LIDA = { [`POST /inbox/${EMAIL.id}/read`]: { status: 204 } };

async function buscar(email = EMAIL.para) {
  await fireEvent.changeText(await screen.findByLabelText("Destinatário"), email);
  await fireEvent.press(screen.getByRole("button", { name: "Ver e-mails" }));
}

describe("caixa de e-mail", () => {
  test("lista na ordem da API e abre a mensagem como texto, marcando como lida", async () => {
    const outra = { ...EMAIL, id: "1b7c2f4e-2d1a-4c3b-9e8f-1a2b3c4d5e6f", assunto: "Outro", lido: true };
    const { de } = mockApi({ [LISTA]: ok([EMAIL, outra]), [UMA]: ok(EMAIL), ...LIDA });
    await abrir("/inbox");
    await buscar();
    const itens = await screen.findAllByRole("button", { name: /GameBug <nao-responda@gamebug.test>/ });
    expect(itens[0]).toHaveAccessibleName(/Confirme seu cadastro no GameBug.*Não lido/);
    expect(itens[1]).toHaveAccessibleName(/Outro.*Lido/);
    await fireEvent.press(itens[0]!);
    expect(await screen.findByText(/Olá, Ana!/)).toBeOnTheScreen();
    expect(screen.queryByText(/html do servidor/)).toBeNull();
    await waitFor(() => expect(de(`POST /inbox/${EMAIL.id}/read`)).toHaveLength(1));
  });

  test("e-mail inválido e caixa vazia", async () => {
    const { pedidos } = mockApi({ [LISTA]: ok([]) });
    await abrir("/inbox");
    await buscar("nada");
    expect(await screen.findByText("Informe um e-mail válido.")).toBeOnTheScreen();
    expect(pedidos).toHaveLength(0);
    await buscar();
    expect(await screen.findByText("Nenhum e-mail para este destinatário.")).toBeOnTheScreen();
  });

  test("link de confirmação abre dentro do app", async () => {
    const { de } = mockApi({ [UMA]: ok({ ...EMAIL, lido: true }), "POST /auth/confirm": ok({}) });
    await abrir(`/inbox/${EMAIL.id}`);
    await fireEvent.press(await screen.findByRole("link", { name: EMAIL.links[0]! }));
    expect(await screen.findByText("Conta confirmada. Entre com seu e-mail e senha.")).toBeOnTheScreen();
    expect(de("POST /auth/confirm")[0]!.body).toEqual({ token: "tok-1" });
  });

  test("confirmar uma conta estando logado mostra o resultado na própria tela", async () => {
    mockApi({ ...LOGIN, [UMA]: ok({ ...EMAIL, lido: true }), "POST /auth/confirm": ok({}) });
    await abrir(`/inbox/${EMAIL.id}`, { logado: true });
    await fireEvent.press(await screen.findByRole("link", { name: EMAIL.links[0]! }));
    expect(await screen.findByText("Conta confirmada. Entre com seu e-mail e senha.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/confirmar");
  });

  test("outro link abre no navegador do aparelho", async () => {
    const abrirUrl = jest.spyOn(Linking, "openURL").mockResolvedValue();
    const link = "http://localhost:8180/pedidos/1";
    mockApi({ [UMA]: ok({ ...EMAIL, lido: true, links: [link] }) });
    await abrir(`/inbox/${EMAIL.id}`);
    await fireEvent.press(await screen.findByRole("link", { name: link }));
    expect(abrirUrl).toHaveBeenCalledWith(link);
  });

  test("mensagem inexistente", async () => {
    mockApi({ [UMA]: problema(404, "E-mail não encontrado.") });
    await abrir(`/inbox/${EMAIL.id}`);
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail não encontrado.");
  });
});
