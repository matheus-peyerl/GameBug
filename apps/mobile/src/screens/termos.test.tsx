import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { mockApi } from "../../test/api";
import { abrir, limpar, LOGIN, SERVIDOR } from "../../test/app";

beforeEach(limpar);

const pagina = () => {
  const [web] = screen.container.queryAll((e) => e.type === "WebView");
  if (!web) throw new Error("Sem página web");
  return web;
};
async function abrirTermos() {
  mockApi(LOGIN);
  await abrir("/sobre", { logado: true });
  await fireEvent.press(await screen.findByRole("button", { name: "Termos de uso" }));
  await screen.findByRole("header", { name: "Termos de uso" });
}

test("abre a página do servidor escolhido; Li e entendi volta ao app", async () => {
  await abrirTermos();
  expect(pagina().props.source).toEqual({ uri: `${SERVIDOR}/termos.html` });
  await fireEvent(pagina(), "message", { nativeEvent: { data: "outra coisa" } });
  expect(screen).toHavePathname("/termos");
  // Toque duplo: a segunda mensagem não volta mais uma tela.
  const { onMessage } = pagina().props as { onMessage: (e: object) => void };
  await act(() => {
    onMessage({ nativeEvent: { data: "entendi" } });
    onMessage({ nativeEvent: { data: "entendi" } });
  });
  await waitFor(() => expect(screen).toHavePathname("/sobre"));
});

test.each(["error", "httpError"])("%s: avisa e tenta de novo", async (evento) => {
  await abrirTermos();
  await fireEvent(pagina(), evento, { nativeEvent: {} });
  expect(await screen.findByText("Não foi possível abrir os termos de uso.")).toBeOnTheScreen();
  expect(() => pagina()).toThrow();
  await fireEvent.press(screen.getByRole("button", { name: "Tentar de novo" }));
  expect(pagina()).toBeTruthy();
});
