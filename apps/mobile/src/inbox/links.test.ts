import { internalRoute } from "./links";

test.each([
  ["http://localhost:8180/confirmar?token=a", { tela: "confirmar", token: "a" }],
  ["https://x.com/redefinir-senha?token=b%2Bc", { tela: "redefinir-senha", token: "b+c" }],
  ["http://10.0.2.2:8180/confirmar?x=1&token=a#y", { tela: "confirmar", token: "a" }],
  ["http://x/confirmar", null],
  ["http://x/confirmar?token=", null],
  ["http://x/pedidos/1?token=a", null],
  ["http://x/confirmar?token=%E0%A4%A", null],
  ["nada", null],
])("%s", (link, rota) => {
  expect(internalRoute(link)).toEqual(rota);
});
