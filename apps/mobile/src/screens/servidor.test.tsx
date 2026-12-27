import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { mockApi, semRede } from "../../test/api";

const SAUDE = { status: 200, body: { status: "ok", database: "ok" } };

beforeEach(async () => AsyncStorage.clear());

describe("tela Servidor", () => {
  test("primeira abertura: endereço padrão, testar e continuar", async () => {
    mockApi({ "GET /health": SAUDE });
    await renderRouter("./app");
    const campo = await screen.findByLabelText("Endereço");
    expect(campo).toHaveProp("value", "http://10.0.2.2:8180");
    await fireEvent.press(screen.getByTestId("servidor-testar"));
    expect(await screen.findByText("Conexão funcionando.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("servidor-continuar"));
    await waitFor(() => expect(screen).toHavePathname("/login"));
    expect(await AsyncStorage.getItem("gb_servidor")).toBe("http://10.0.2.2:8180");
  });

  test("servidor desligado: mostra o erro e ainda deixa continuar", async () => {
    mockApi({ "GET /health": semRede() });
    await renderRouter("./app");
    await fireEvent.press(await screen.findByTestId("servidor-testar"));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Não foi possível falar com o servidor/);
    await fireEvent.press(screen.getByTestId("servidor-continuar"));
    await waitFor(() => expect(screen).toHavePathname("/login"));
  });

  test("endereço que redireciona para https: o teste corrige o campo e Continuar guarda o final", async () => {
    mockApi({ "GET /health": { ...SAUDE, url: "https://gamebug.exemplo.com/api/health" } });
    await renderRouter("./app");
    await fireEvent.changeText(await screen.findByTestId("servidor-endereco"), "gamebug.exemplo.com");
    await fireEvent.press(screen.getByTestId("servidor-testar"));
    expect(await screen.findByText("Conexão funcionando.")).toBeOnTheScreen();
    expect(screen.getByTestId("servidor-endereco")).toHaveProp("value", "https://gamebug.exemplo.com");
    await fireEvent.press(screen.getByTestId("servidor-continuar"));
    await waitFor(() => expect(screen).toHavePathname("/login"));
    expect(await AsyncStorage.getItem("gb_servidor")).toBe("https://gamebug.exemplo.com");
  });

  test("endereço inválido não é guardado nem testado", async () => {
    const api = mockApi({});
    await renderRouter("./app");
    await fireEvent.changeText(await screen.findByTestId("servidor-endereco"), "ftp://x");
    for (const botao of ["servidor-testar", "servidor-continuar"]) {
      await fireEvent.press(screen.getByTestId(botao));
      expect(await screen.findByTestId("servidor-endereco-erro")).toHaveTextContent(
        "Informe um endereço válido, como http://10.0.2.2:8180.",
      );
    }
    expect(screen).toHavePathname("/servidor");
    expect(api.pedidos).toHaveLength(0);
    expect(await AsyncStorage.getItem("gb_servidor")).toBeNull();
  });

  test("mudar o endereço apaga o resultado do teste anterior", async () => {
    mockApi({ "GET /health": SAUDE });
    await renderRouter("./app");
    await fireEvent.press(await screen.findByTestId("servidor-testar"));
    await screen.findByText("Conexão funcionando.");
    await fireEvent.changeText(screen.getByTestId("servidor-endereco"), "http://outro:1");
    expect(screen.queryByText("Conexão funcionando.")).toBeNull();
  });

  test("com servidor guardado, abre direto no login", async () => {
    await AsyncStorage.setItem("gb_servidor", "http://10.0.2.2:8180");
    mockApi({});
    await renderRouter("./app");
    await waitFor(() => expect(screen).toHavePathname("/login"));
  });
});
