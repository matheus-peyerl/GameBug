import type { ExpoConfig } from "expo/config";
import config from "../app.config";

type Mod = (c: object) => Promise<{ modResults: { manifest: { application: { $: object }[] } } }>;

test("o .apk sai com o GWP-ASan desligado, que derruba o Hermes ao abrir", async () => {
  const mod = (config as ExpoConfig & { mods?: { android?: { manifest?: Mod } } }).mods?.android?.manifest;
  const saida = await mod?.({
    modRequest: {},
    modResults: { manifest: { application: [{ $: { "android:name": ".MainApplication" } }] } },
  });
  expect(saida?.modResults.manifest.application[0]?.$).toMatchObject({ "android:gwpAsanMode": "never" });
});
