// Preparação dos testes internos do app (os testes do produto ficam fora deste repositório).
import type * as Crypto from "node:crypto";

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual<object>("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

// No aparelho a configuração vem embutida no .apk; aqui, do próprio app.config.ts.
jest.mock("expo-constants", () => {
  const expoConfig = jest.requireActual<{ default: object }>("../app.config").default;
  const real = jest.requireActual<{ default: object }>("expo-constants");
  return { ...real, __esModule: true, default: { ...real.default, expoConfig } };
});

// Armazenamento seguro em memória, com a mesma interface assíncrona.
jest.mock("expo-secure-store", () => {
  const dados = new Map<string, string>();
  return {
    getItemAsync: jest.fn((k: string) => Promise.resolve(dados.get(k) ?? null)),
    setItemAsync: jest.fn((k: string, v: string) => Promise.resolve(void dados.set(k, v))),
    deleteItemAsync: jest.fn((k: string) => Promise.resolve(void dados.delete(k))),
  };
});

jest.mock("expo-crypto", () => {
  const { createHash } = jest.requireActual<Pick<typeof Crypto, "createHash">>("node:crypto");
  return {
    CryptoDigestAlgorithm: { SHA256: "SHA-256" },
    digestStringAsync: (_: string, texto: string) =>
      Promise.resolve(createHash("sha256").update(texto).digest("hex")),
  };
});
