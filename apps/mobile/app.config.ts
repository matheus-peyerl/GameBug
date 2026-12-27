import type { ExpoConfig } from "expo/config";
import { AndroidConfig, withAndroidManifest } from "expo/config-plugins";

const config: ExpoConfig = {
  name: "GameBug",
  slug: "gamebug",
  version: "0.1.0",
  scheme: "gamebug",
  platforms: ["android"],
  // Girar a tela faz parte do que se testa num celular.
  orientation: "default",
  userInterfaceStyle: "dark",
  backgroundColor: "#0f172a",
  icon: "./assets/icon.png",
  android: {
    package: "br.gamebug.app",
    versionCode: 1,
    // Reinstalar começa do zero: nada volta pelo backup da conta Google.
    allowBackup: false,
    adaptiveIcon: { foregroundImage: "./assets/adaptive-icon.png", backgroundColor: "#0f172a" },
  },
  plugins: [
    ["expo-router", { sitemap: false }],
    "expo-secure-store",
    // Só avisos locais: nenhum serviço de push. O ícone da barra precisa ser branco com fundo transparente.
    ["expo-notifications", { icon: "./assets/notification-icon.png", color: "#7c3aed" }],
    // A câmera só tira fotos: sem pedir o microfone.
    ["expo-image-picker", { microphonePermission: false }],
    // O GameBug local responde em http (http://10.0.2.2:8180), que o Android bloqueia por padrão.
    ["expo-build-properties", { android: { usesCleartextTraffic: true } }],
  ],
};

// O Android liga o GWP-ASan (um verificador de memória) em cerca de 1% das aberturas. Ao percorrer a pilha do
// Hermes, ele derruba o app: seria uma falha ao acaso, fora do catálogo de bugs.
export default withAndroidManifest(config, (c) => {
  const app = AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
  Object.assign(app.$, { "android:gwpAsanMode": "never" });
  return c;
});
