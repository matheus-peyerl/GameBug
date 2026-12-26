import { normalizeServerUrl, SERVIDOR_PADRAO } from "./url";

const INVALIDO = "Informe um endereço válido, como http://10.0.2.2:8180.";

describe("normalizeServerUrl", () => {
  test("o padrão é o computador visto do emulador", () => {
    expect(SERVIDOR_PADRAO).toBe("http://10.0.2.2:8180");
    expect(normalizeServerUrl(SERVIDOR_PADRAO)).toEqual({ ok: true, url: SERVIDOR_PADRAO });
  });

  test.each([
    [" 10.0.2.2:8180/ ", "http://10.0.2.2:8180"],
    ["https://gamebug.exemplo.com/api/", "https://gamebug.exemplo.com"],
    ["HTTP://GameBug.Exemplo.com", "http://gamebug.exemplo.com"],
    ["localhost:8180", "http://localhost:8180"],
    ["https://exemplo.com:8443", "https://exemplo.com:8443"],
    ["https://exemplo.com:443", "https://exemplo.com"],
    ["http://exemplo.com:80/", "http://exemplo.com"],
  ])("%j → %s", (texto, url) => {
    expect(normalizeServerUrl(texto)).toEqual({ ok: true, url });
  });

  test.each([
    "",
    "   ",
    "ftp://x",
    "http://",
    "a b",
    "http://a b",
    "http://x:porta",
    "http://x:99999",
    "http://u:s@x",
  ])("%j é recusado", (texto) => {
    expect(normalizeServerUrl(texto)).toEqual({ ok: false, mensagem: INVALIDO });
  });
});
