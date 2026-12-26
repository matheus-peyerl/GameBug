import { fireEvent, render, screen } from "@testing-library/react-native";
import { Button } from "./Button";
import { Field } from "./Field";
import { Notice } from "./Notice";
import { Screen } from "./Screen";

describe("componentes", () => {
  test("Field é achado pelo rótulo e mostra o erro", async () => {
    await render(<Field rotulo="Senha" erro="Informe a senha." testID="login-senha" />);
    expect(screen.getByLabelText("Senha")).toHaveProp("testID", "login-senha");
    expect(screen.getByTestId("login-senha-erro")).toHaveTextContent("Informe a senha.");
  });

  test("Field sem testID não cria nenhum identificador", async () => {
    await render(<Field rotulo="Nome" erro="Campo obrigatório." />);
    expect(screen.getByText("Campo obrigatório.")).not.toHaveProp("testID");
    expect(screen.getByLabelText("Nome")).not.toHaveProp("testID");
  });

  test("Button chama onPress; ocupado, fica desabilitado e não chama", async () => {
    const onPress = jest.fn();
    await render(<Button rotulo="Entrar" onPress={onPress} />);
    await fireEvent.press(screen.getByRole("button", { name: "Entrar" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    await screen.rerender(<Button rotulo="Entrando..." onPress={onPress} ocupado />);
    const botao = screen.getByRole("button", { name: "Entrando..." });
    expect(botao).toBeDisabled();
    await fireEvent.press(botao);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test("Notice é anunciado como alerta", async () => {
    await render(<Notice tipo="erro" texto="Algo deu errado." />);
    const alerta = screen.getByRole("alert");
    expect(alerta).toHaveTextContent("Algo deu errado.");
    expect(alerta).toHaveProp("accessibilityLiveRegion", "assertive");
  });

  test("Screen tem o título como cabeçalho", async () => {
    await render(<Screen titulo="Servidor">{null}</Screen>);
    expect(screen.getByRole("header", { name: "Servidor" })).toBeOnTheScreen();
  });
});
