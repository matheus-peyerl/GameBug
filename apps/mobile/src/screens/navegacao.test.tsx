import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { mockApi } from "../../test/api";
import { abrir, limpar, LOGIN } from "../../test/app";

beforeEach(limpar);

test("depois do login não há para onde voltar; em Conta, Voltar vai para o Início", async () => {
  mockApi(LOGIN);
  await abrir();
  await fireEvent.changeText(await screen.findByTestId("login-usuario"), "qa_user");
  await fireEvent.changeText(screen.getByTestId("login-senha"), "gamebug123");
  await fireEvent.press(screen.getByTestId("login-entrar"));
  await screen.findByText("Olá, qa_user!");
  expect(router.canGoBack()).toBe(false);
  await fireEvent.press(screen.getByRole("tab", { name: /Conta/ }));
  await waitFor(() => expect(screen).toHavePathname("/conta"));
  await act(() => router.back());
  await waitFor(() => expect(screen).toHavePathname("/inicio"));
});

test("sem login, as abas não abrem", async () => {
  mockApi({});
  await abrir("/conta");
  await waitFor(() => expect(screen).toHavePathname("/login"));
});
