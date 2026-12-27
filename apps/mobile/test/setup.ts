// Preparação dos testes internos do app (os testes do produto ficam fora deste repositório).
import type * as Crypto from "node:crypto";
import type * as React from "react";
import "react-native-gesture-handler/jestSetup";
// Antes de `expo-router/testing-library`, que troca o Reanimated por um simulado incompleto.
import "react-native-gesture-handler";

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
    randomUUID: jest.requireActual<Pick<typeof Crypto, "randomUUID">>("node:crypto").randomUUID,
    CryptoDigestAlgorithm: { SHA256: "SHA-256" },
    digestStringAsync: (_: string, texto: string) =>
      Promise.resolve(createHash("sha256").update(texto).digest("hex")),
  };
});

// O gesto de deslizar é do sistema: nos testes, `fireEvent(item, "swipeableOpen", "right")` faz as vezes dele.
jest.mock("react-native-gesture-handler/ReanimatedSwipeable", () => {
  const { createElement } = jest.requireActual<typeof React>("react");
  return { __esModule: true, default: (props: object) => createElement("Swipeable", props) };
});

jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn(() => Promise.resolve(true)) }));

// A galeria e a câmera são telas do Android: cada teste diz o que elas devolvem.
jest.mock("expo-image-picker", () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));
jest.mock("expo-file-system", () => ({
  File: function (this: { uri: string }, caminho: string) {
    this.uri = caminho;
  },
}));

// A barra de notificações e a permissão são do Android: `test/notificacoes.ts` responde por elas.
jest.mock("expo-notifications", () => ({
  AndroidImportance: { DEFAULT: 5 },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve(null)),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve("n")),
  dismissAllNotificationsAsync: jest.fn(() => Promise.resolve()),
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  getPermissionsAsync: jest.fn(() => Promise.resolve({ granted: false, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(() => Promise.resolve({ granted: false, canAskAgain: true })),
}));

// A conexão do aparelho: `test/tela.ts` liga e desliga.
jest.mock("expo-network", () => ({
  getNetworkStateAsync: jest.fn(() => Promise.resolve({ isConnected: true })),
  addNetworkStateListener: jest.fn(() => ({ remove: jest.fn() })),
}));

// A página web roda fora do JavaScript do app.
jest.mock("react-native-webview", () => {
  const { createElement } = jest.requireActual<typeof React>("react");
  return { WebView: (props: object) => createElement("WebView", props) };
});

// O calendário é um diálogo do Android: `escolherDia` (test/calendario.ts) responde por ele.
jest.mock("@react-native-community/datetimepicker", () => ({
  DateTimePickerAndroid: { open: jest.fn(), dismiss: jest.fn() },
}));
