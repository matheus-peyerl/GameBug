import { createSseParser, type SseEvent } from "./sse";

function ler(...pedacos: string[]) {
  const eventos: SseEvent[] = [];
  const parser = createSseParser((e) => eventos.push(e));
  pedacos.forEach((p) => parser(p));
  return eventos;
}

test("eventos partidos em qualquer ponto, com id, tipo e várias linhas de dados", () => {
  const texto = ': ping\n\nid: 7\nevent: notificacao\ndata: {"a":\ndata: 1}\n\nevent: incidente\ndata: x\n\n';
  const esperado = [
    { id: "7", tipo: "notificacao", dados: '{"a":\n1}' },
    { id: "", tipo: "incidente", dados: "x" },
  ];
  expect(ler(texto)).toEqual(esperado);
  expect(ler(...texto)).toEqual(esperado);
  expect(ler(...texto.replaceAll("\n", "\r\n"))).toEqual(esperado);
});

test("evento sem dados ou ainda sem a linha em branco não sai", () => {
  expect(ler("event: notificacao\n\n", "data: meio\n")).toEqual([]);
});
