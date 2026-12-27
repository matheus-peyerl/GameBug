import { appPath } from "./links";

test.each([
  ["/pedidos/abc", "/pedido/abc"],
  ["/biblioteca?aba=alugados", "/biblioteca?aba=alugados"],
  ["/assinatura", "/assinatura"],
  ["/jogos/vale-dos-ecos", "/jogo/vale-dos-ecos"],
  [null, null],
  ["/admin", null],
  ["https://exemplo.test/jogos/x", null],
])("o link %s do site abre %s", (link, tela) => {
  expect(appPath(link)).toBe(tela);
});
