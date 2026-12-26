import * as SecureStore from "expo-secure-store";
import { sessionStore } from "./session-store";

const S = { servidor: "http://a.test", access: "a", refresh: "r" };

describe("sessionStore", () => {
  test("grava, lê e apaga", async () => {
    await sessionStore.gravar(S);
    expect(await sessionStore.ler(S.servidor)).toEqual(S);
    await sessionStore.apagar();
    expect(await sessionStore.ler(S.servidor)).toBeNull();
  });

  test("sessão de outro servidor não é devolvida nem apagada pela leitura", async () => {
    await sessionStore.gravar(S);
    expect(await sessionStore.ler("http://b.test")).toBeNull();
    expect(await sessionStore.ler(S.servidor)).toEqual(S);
  });

  test.each(["{", "null", '{"servidor":"http://a.test"}'])(
    "conteúdo corrompido (%s) conta como sem sessão",
    async (v) => {
      await SecureStore.setItemAsync("gb_sessao", v);
      expect(await sessionStore.ler(S.servidor)).toBeNull();
    },
  );

  test("leitura que falha (chave do Android perdida) conta como sem sessão", async () => {
    jest.mocked(SecureStore.getItemAsync).mockRejectedValueOnce(new Error("decrypt"));
    expect(await sessionStore.ler(S.servidor)).toBeNull();
  });
});
