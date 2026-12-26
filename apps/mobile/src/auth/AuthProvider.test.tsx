import { act, renderHook, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ReactNode } from "react";
import { mockApi, pendente } from "../../test/api";
import { limpar, LOGIN, SERVIDOR, SESSAO } from "../../test/app";
import { ServerProvider, useServer } from "../server/ServerProvider";
import { AuthProvider, useAuth } from "./AuthProvider";
import { sessionStore } from "./session-store";

const NOVO = "http://novo.test";
const wrapper = ({ children }: { children: ReactNode }) => (
  <ServerProvider>
    <AuthProvider>{children}</AuthProvider>
  </ServerProvider>
);
const montar = () => renderHook(() => ({ auth: useAuth(), servidor: useServer() }), { wrapper });
const esperar = () => act(() => new Promise<void>((r) => setTimeout(r, 20)));

beforeEach(async () => {
  await limpar();
  await AsyncStorage.setItem("gb_servidor", SERVIDOR);
});

/** Logado, com um `/auth/me` ainda sem resposta. */
async function comRecargaPendente() {
  await sessionStore.gravar(SESSAO);
  const me = pendente(LOGIN["GET /auth/me"]);
  let vezes = 0;
  mockApi({
    "GET /auth/me": () => (vezes++ === 0 ? LOGIN["GET /auth/me"] : me.rota()),
    "POST /auth/logout": { status: 204 },
  });
  const { result } = await montar();
  await waitFor(() => expect(result.current.auth.status).toBe("logado"));
  await act(() => void result.current.auth.recarregar());
  await esperar();
  return { result, me };
}

describe("respostas atrasadas de uma sessão que já acabou", () => {
  test("trocou de servidor antes do /auth/me responder: continua no login", async () => {
    const { result, me } = await comRecargaPendente();
    await act(() => result.current.servidor.salvar(NOVO));
    await waitFor(() => expect(result.current.auth.status).toBe("anonimo"));
    await act(() => me.responder());
    await esperar();
    expect(result.current.auth).toMatchObject({ status: "anonimo", me: null });
  });

  test("saiu antes do /auth/me responder: continua fora", async () => {
    const { result, me } = await comRecargaPendente();
    await act(() => result.current.auth.logout());
    await act(() => me.responder());
    await esperar();
    expect(result.current.auth).toMatchObject({ status: "anonimo", motivo: "saiu" });
  });

  test("login pendente no servidor antigo não grava por cima da sessão do novo", async () => {
    const antigo = pendente(LOGIN["POST /auth/login"]);
    mockApi({ ...LOGIN, "POST /auth/login": antigo.rota });
    const { result } = await montar();
    await waitFor(() => expect(result.current.auth.status).toBe("anonimo"));
    let fim: Promise<void> = Promise.resolve();
    await act(() => {
      fim = result.current.auth.login("qa_user", "gamebug123");
    });
    await act(() => result.current.servidor.salvar(NOVO));
    await esperar();
    const nova = { servidor: NOVO, access: "b", refresh: "b" };
    await sessionStore.gravar(nova);
    await act(async () => {
      antigo.responder();
      await fim;
    });
    expect(await sessionStore.ler(NOVO)).toEqual(nova);
    expect(result.current.auth.status).toBe("anonimo");
  });
});
