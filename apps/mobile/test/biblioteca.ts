import type { Charge, Library, PlanInfo, Rental, Subscription } from "@gamebug/shared";
import { problema } from "./api";
import { ok } from "./app";

export const aluguel = (extra: Partial<Rental> = {}): Rental => ({
  id: "a1",
  jogo_id: 20,
  slug: "noite-sem-lua",
  nome: "Noite sem Lua",
  status: "ativo",
  inicio: "2026-01-05",
  ultimo_dia: "2026-01-11",
  comeca_em: "2026-01-05T03:00:00.000Z",
  vence_em: "2026-01-12T03:00:00.000Z",
  dias_restantes: 2,
  encerrado_em: null,
  pedidos: [],
  ...extra,
});
export const EXPIRADO = aluguel({
  id: "a2",
  jogo_id: 5,
  slug: "reino-de-quartzo",
  nome: "Reino de Quartzo",
  status: "expirado",
  comeca_em: "2026-01-05T04:00:00.000Z",
  vence_em: "2026-01-08T03:00:00.000Z",
  dias_restantes: 0,
});
export const BIBLIOTECA: Library = {
  comprados: [
    {
      jogo_id: 23,
      slug: "torres-de-cristal",
      nome: "Torres de Cristal",
      comprado_em: "2026-01-02T12:00:00.000Z",
    },
    { jogo_id: 17, slug: "arena-de-gelo", nome: "Ária de Gelo", comprado_em: "2026-01-01T12:00:00.000Z" },
  ],
  alugados: [],
  do_plano: { acesso: false, jogos: [] },
};
export const DO_PLANO: Library = {
  ...BIBLIOTECA,
  do_plano: { acesso: true, jogos: [{ jogo_id: 20, slug: "noite-sem-lua", nome: "Noite sem Lua" }] },
};
export const ACESSO = { "GET /library": ok(BIBLIOTECA), "GET /rentals": ok([aluguel(), EXPIRADO]) };

export const assinatura = (extra: Partial<Subscription> = {}): Subscription => ({
  id: "s1",
  plano: "premium",
  status: "teste",
  iniciada_em: "2026-01-10",
  teste_ate: "2026-01-16",
  periodo_inicio: "2026-01-10",
  periodo_fim: "2026-01-16",
  proxima_cobranca: { data: "2026-01-17", valor: 49.9, plano: "premium" },
  dia_ancora: 17,
  acesso_ate: null,
  downgrade_para: null,
  pendente_desde: null,
  motivo_recusa: null,
  encerrada_em: null,
  cartao: { final: "1111", validade: "12/30" },
  hoje: "2026-01-10",
  ...extra,
});
export const PENDENTE = assinatura({
  status: "pendente",
  proxima_cobranca: null,
  pendente_desde: "2026-01-08",
  motivo_recusa: "Saldo insuficiente.",
});

export const planos = (extra: Partial<PlanInfo> = {}): PlanInfo[] => [
  {
    id: "basico",
    nome: "Básico",
    preco: 29.9,
    jogos_inclusos: 10,
    teste_gratis_dias: 7,
    ...COM_LOGIN,
    ...extra,
  },
  {
    id: "premium",
    nome: "Premium",
    preco: 49.9,
    jogos_inclusos: 20,
    teste_gratis_dias: 7,
    ...COM_LOGIN,
    ...extra,
  },
];
const COM_LOGIN = { hoje: "2026-01-10", teste_gratis_disponivel: true };

export const cobranca = (extra: Partial<Charge> = {}): Charge => ({
  id: "c1",
  numero: "AS-0001",
  data: "2026-01-10T12:05:00.000Z",
  tipo: "assinatura",
  plano: "basico",
  valor: 29.9,
  status: "aprovada",
  motivo: null,
  cartao_final: "1111",
  ...extra,
});

const semCapas = ok({ itens: [], pagina: 1, tamanho: 4, total: 0, total_paginas: 0 });
/** Rotas da tela Assinatura para quem nunca assinou. */
export const SEM_ASSINATURA = {
  "GET /plans": ok(planos()),
  "GET /subscription": problema(404, "Você não tem assinatura."),
  "GET /subscription/charges": ok([]),
  "GET /games?plano=basico&tamanho=4": semCapas,
  "GET /games?plano=premium&tamanho=4": semCapas,
};
