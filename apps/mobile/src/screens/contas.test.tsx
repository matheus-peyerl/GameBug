import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { mockApi, problema } from "../../test/api";
import { abrir, limpar, ok } from "../../test/app";

beforeEach(limpar);
const escrever = async (rotulo: string, texto: string) =>
  fireEvent.changeText(await screen.findByLabelText(rotulo), texto);
const tocar = async (nome: string) => fireEvent.press(await screen.findByRole("button", { name: nome }));
const INVALIDO = problema(422, "Código inválido ou expirado.");

describe("cadastro", () => {
  async function preencher(confirmacao = "segredo123") {
    await escrever("Nome", "Ana Teste");
    await escrever("E-mail", "qa+1@exemplo.test");
    await escrever("Senha", "segredo123");
    await escrever("Confirmar senha", confirmacao);
    await tocar("Criar conta");
  }

  test("sucesso leva à confirmação com o e-mail preenchido", async () => {
    const { de } = mockApi({
      "POST /auth/register": { status: 201, body: { email: "qa+1@exemplo.test", status: "pendente" } },
    });
    await abrir("/cadastro");
    await preencher();
    expect(await screen.findByTestId("confirmar-email")).toHaveProp("value", "qa+1@exemplo.test");
    expect(de("POST /auth/register")[0]!.body).toEqual({
      nome: "Ana Teste",
      email: "qa+1@exemplo.test",
      senha: "segredo123",
    });
  });

  test("senhas diferentes e regra da senha não chegam ao servidor", async () => {
    const { pedidos } = mockApi({});
    await abrir("/cadastro");
    await preencher("outra1234");
    expect(await screen.findByText("As senhas não conferem.")).toBeOnTheScreen();
    await escrever("Senha", "curta");
    await tocar("Criar conta");
    expect(await screen.findByText("A senha precisa ter de 8 a 64 caracteres.")).toBeOnTheScreen();
    expect(pedidos).toHaveLength(0);
  });

  test("e-mail repetido", async () => {
    mockApi({ "POST /auth/register": problema(409, "Este e-mail já está cadastrado.") });
    await abrir("/cadastro");
    await preencher();
    expect(await screen.findByRole("alert")).toHaveTextContent("Este e-mail já está cadastrado.");
  });
});

describe("confirmação", () => {
  test("por código: teclado numérico e login com o aviso", async () => {
    const { de } = mockApi({ "POST /auth/confirm": ok({ email: "a@b.co", status: "ativa" }) });
    await abrir("/confirmar?email=a%40b.co");
    const codigo = await screen.findByTestId("confirmar-codigo");
    expect(codigo).toHaveProp("keyboardType", "number-pad");
    await fireEvent.changeText(codigo, "482913");
    await fireEvent.press(screen.getByTestId("confirmar-enviar"));
    expect(await screen.findByText("Conta confirmada. Entre com seu e-mail e senha.")).toBeOnTheScreen();
    expect(screen).toHavePathname("/login");
    expect(de("POST /auth/confirm")[0]!.body).toEqual({ email: "a@b.co", codigo: "482913" });
  });

  test("código recusado", async () => {
    mockApi({ "POST /auth/confirm": INVALIDO });
    await abrir("/confirmar?email=a%40b.co");
    await fireEvent.changeText(await screen.findByTestId("confirmar-codigo"), "000000");
    await fireEvent.press(screen.getByTestId("confirmar-enviar"));
    expect(await screen.findByTestId("confirmar-erro")).toHaveTextContent("Código inválido ou expirado.");
  });

  test("com o token do link, confirma sozinha uma vez", async () => {
    const { de } = mockApi({ "POST /auth/confirm": ok({ email: "a@b.co", status: "ativa" }) });
    await abrir("/confirmar?token=tok-1");
    await screen.findByText("Conta confirmada. Entre com seu e-mail e senha.");
    expect(de("POST /auth/confirm").map((p) => p.body)).toEqual([{ token: "tok-1" }]);
  });

  test("reenviar código", async () => {
    const { de } = mockApi({ "POST /auth/confirm/resend": { status: 202 } });
    await abrir("/confirmar?email=a%40b.co");
    await fireEvent.press(await screen.findByTestId("confirmar-reenviar"));
    expect(
      await screen.findByText("Se a conta estiver pendente, enviamos um novo código."),
    ).toBeOnTheScreen();
    expect(de("POST /auth/confirm/resend")[0]!.body).toEqual({ email: "a@b.co" });
  });
});

describe("recuperação de senha", () => {
  test("pedir mostra a mensagem e leva à redefinição com o e-mail", async () => {
    const mensagem = "Se o e-mail estiver cadastrado, enviaremos as instruções.";
    mockApi({ "POST /auth/password/forgot": { status: 202, body: { mensagem } } });
    await abrir("/esqueci-senha");
    await escrever("E-mail", "a@b.co");
    await tocar("Enviar instruções");
    expect(await screen.findByText(mensagem)).toBeOnTheScreen();
    await tocar("Já tenho o código");
    expect(await screen.findByTestId("redefinir-email")).toHaveProp("value", "a@b.co");
  });

  test("redefinir por código", async () => {
    const { de } = mockApi({ "POST /auth/password/reset": ok({ email: "a@b.co" }) });
    await abrir("/redefinir-senha?email=a%40b.co");
    await fireEvent.changeText(await screen.findByTestId("redefinir-codigo"), "482913");
    await fireEvent.changeText(screen.getByTestId("redefinir-senha"), "novaSenha9");
    await fireEvent.press(screen.getByTestId("redefinir-enviar"));
    expect(await screen.findByText("Senha alterada. Entre com a nova senha.")).toBeOnTheScreen();
    expect(de("POST /auth/password/reset")[0]!.body).toEqual({
      email: "a@b.co",
      codigo: "482913",
      nova_senha: "novaSenha9",
    });
    await tocar("Ir para o login");
    await waitFor(() => expect(screen).toHavePathname("/login"));
  });

  test("redefinir pelo link: só a nova senha, e o código recusado aparece", async () => {
    const { de } = mockApi({ "POST /auth/password/reset": INVALIDO });
    await abrir("/redefinir-senha?token=tok-2");
    await fireEvent.changeText(await screen.findByTestId("redefinir-senha"), "novaSenha9");
    expect(screen.queryByTestId("redefinir-codigo")).toBeNull();
    await fireEvent.press(screen.getByTestId("redefinir-enviar"));
    expect(await screen.findByTestId("redefinir-erro")).toHaveTextContent("Código inválido ou expirado.");
    expect(de("POST /auth/password/reset")[0]!.body).toEqual({ token: "tok-2", nova_senha: "novaSenha9" });
  });
});
