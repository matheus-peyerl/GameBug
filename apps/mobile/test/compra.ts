import type { CartItem, Order } from "@gamebug/shared";
import { carrinho } from "./app";

export const item = (id: number, nome: string, extra: Partial<CartItem> = {}): CartItem => ({
  jogo_id: id,
  slug: nome.toLowerCase().replace(/ /g, "-"),
  nome,
  preco: 79.9,
  preco_promocional: null,
  em_promocao: false,
  preco_vigente: 79.9,
  tipo: "compra",
  dias: null,
  inicio: null,
  ultimo_dia: null,
  renovacao_de: null,
  ...extra,
});

export const VALE = item(3, "Vale dos Ecos");
export const NOITE = item(20, "Noite sem Lua");
export const FAROL = item(12, "Ultimo Farol");
export const TRES = carrinho([VALE, NOITE, FAROL], { subtotal: 239.7, total: 239.7 });
export const UM = carrinho([VALE], { subtotal: 79.9, total: 79.9 });

export const PEDIDO: Order = {
  id: "9d2f3c4b-5a6e-4f70-8b91-a2b3c4d5e6f7",
  numero: "GB-0004",
  criado_em: "2026-01-10T12:06:00.000Z",
  status: "pago",
  itens: [
    {
      jogo_id: 3,
      slug: "vale-dos-ecos",
      nome: "Vale dos Ecos",
      preco_pago: 79.9,
      preco_original: 79.9,
      tipo: "compra",
      dias: null,
      inicio: null,
      ultimo_dia: null,
      renovacao: null,
    },
  ],
  subtotal: 79.9,
  cupom: null,
  desconto_cupom: 0,
  total: 79.9,
  pagamento: { tipo: "cartao", final: "1111", parcelas: 1 },
  comprador_email: "qa+1@exemplo.test",
};
