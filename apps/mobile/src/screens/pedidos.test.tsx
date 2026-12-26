import type { Order } from "@gamebug/shared";
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { setStringAsync } from "expo-clipboard";
import { mockApi, problema, type Rota } from "../../test/api";
import { abrir, limpar, LOGIN, ok } from "../../test/app";
import { PEDIDO } from "../../test/compra";

beforeEach(limpar);

const PIX: Order = {
  ...PEDIDO,
  status: "aguardando_pagamento",
  pagamento: { tipo: "pix", codigo: "00020126GAMEBUG", expira_em: "2026-01-10T12:36:00.000Z" },
};
const ROTA = `/orders/${PEDIDO.id}`;
async function abrirPedido(rotas: Record<string, Rota>, extra = "") {
  const api = mockApi({ ...LOGIN, ...rotas });
  await abrir(`/pedido/${PEDIDO.id}${extra}`, { logado: true });
  return api;
}

test("Meus pedidos abre pela Conta, na ordem do servidor, e leva ao pedido", async () => {
  const resumo = (id: string, numero: string) => ({
    id,
    numero,
    criado_em: PEDIDO.criado_em,
    status: "pago",
    quantidade: 1,
    total: 79.9,
  });
  mockApi({
    ...LOGIN,
    "GET /orders": ok([resumo(PEDIDO.id, "GB-0004"), resumo("x", "GB-0003")]),
    [`GET ${ROTA}`]: ok(PEDIDO),
  });
  await abrir("/conta", { logado: true });
  await fireEvent.press(await screen.findByTestId("conta-pedidos"));
  await screen.findByTestId("pedidos-lista");
  expect(screen.getAllByText(/^Pedido GB/).map((e) => e.children[0])).toEqual([
    "Pedido GB-0004",
    "Pedido GB-0003",
  ]);
  await fireEvent.press(screen.getByTestId("pedido-GB-0004"));
  expect(await screen.findByTestId("pedido-numero")).toHaveTextContent("Pedido GB-0004");
});

test("sem pedidos", async () => {
  mockApi({ ...LOGIN, "GET /orders": ok([]) });
  await abrir("/pedidos", { logado: true });
  expect(await screen.findByTestId("pedidos-vazio")).toHaveTextContent(/Você ainda não fez pedidos/);
});

test("detalhe: itens, totais e pagamento; o desconto é a diferença, como no site", async () => {
  await abrirPedido({
    [`GET ${ROTA}`]: ok({ ...PEDIDO, cupom: "UMAVEZ", desconto_cupom: 0, total: 67.91 }),
  });
  expect(await screen.findByTestId("pedido-status")).toHaveTextContent("Pago");
  expect(screen.getByText("Vale dos Ecos")).toBeOnTheScreen();
  expect(screen.getByTestId("pedido-desconto")).toHaveTextContent("- R$ 11,99");
  expect(screen.getByTestId("pedido-total")).toHaveTextContent("R$ 67,91");
  expect(screen.getByTestId("pedido-pagamento")).toHaveTextContent("Cartão final 1111, 1x");
  expect(screen.queryByTestId("pedido-concluido")).toBeNull();
});

test("Pix: copiar e simular o pagamento", async () => {
  const api = await abrirPedido({
    [`GET ${ROTA}`]: ok(PIX),
    [`POST ${ROTA}/pix/confirm`]: ok({ ...PIX, status: "pago" }),
  });
  expect(await screen.findByTestId("pedido-pix-codigo")).toHaveTextContent("00020126GAMEBUG");
  expect(screen.getByText(/^Pague até 10\/01\/2026,? 09:36/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId("pedido-pix-copiar"));
  expect(await screen.findByText("Copiado")).toBeOnTheScreen();
  expect(setStringAsync).toHaveBeenCalledWith("00020126GAMEBUG");
  await fireEvent.press(screen.getByTestId("pedido-pix-simular"));
  await waitFor(() => expect(screen.getByTestId("pedido-status")).toHaveTextContent("Pago"));
  expect(api.de(`POST ${ROTA}/pix/confirm`)).toHaveLength(1);
  expect(screen.queryByTestId("pedido-pix-codigo")).toBeNull();
});

test("Pix expirado: mostra o motivo e relê o pedido", async () => {
  let leituras = 0;
  await abrirPedido({
    [`GET ${ROTA}`]: () => ok({ ...PIX, status: leituras++ === 0 ? "aguardando_pagamento" : "expirado" }),
    [`POST ${ROTA}/pix/confirm`]: problema(409, "Este Pix expirou."),
  });
  await fireEvent.press(await screen.findByTestId("pedido-pix-simular"));
  expect(await screen.findByText("Este Pix expirou.")).toBeOnTheScreen();
  await waitFor(() => expect(screen.getByTestId("pedido-status")).toHaveTextContent("Expirado"));
});

test("pedido inexistente", async () => {
  await abrirPedido({ [`GET ${ROTA}`]: problema(404, "Pedido não encontrado.") });
  expect(await screen.findByText("Pedido não encontrado.")).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: "Voltar para os pedidos" })).toBeOnTheScreen();
});
