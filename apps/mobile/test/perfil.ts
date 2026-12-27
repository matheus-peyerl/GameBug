import type { HistoryItem, HistoryPage, Profile } from "@gamebug/shared";
import { ok } from "./app";

export const perfil = (extra: Partial<Profile> = {}): Profile => ({
  usuario: "qa_user",
  email: null,
  nome_exibicao: "Ana Souza",
  bio: "Amo RPG",
  tem_avatar: false,
  membro_desde: "2026-01-10T12:00:00.000Z",
  preferencias: { ofertas_email: false, avisos: true, esconder_18: false, perfil_publico: false },
  contagem: { biblioteca: 4, lista_desejos: 2, pedidos: 3 },
  ...extra,
});

export const LINHA: HistoryItem = {
  data: "2026-01-09T12:00:00.000Z",
  tipo: "pedido",
  numero: "GB-0002",
  descricao: "Vale dos Ecos",
  valor: 79.9,
  status: "pago",
};
export const historico = (itens: HistoryItem[], extra: Partial<HistoryPage> = {}): HistoryPage => ({
  itens,
  pagina: 1,
  por_pagina: 10,
  total: itens.length,
  total_paginas: itens.length > 0 ? 1 : 0,
  ...extra,
});
export const PERFIL = {
  "GET /profile": ok(perfil()),
  "GET /profile/history?pagina=1&ordem=data&direcao=desc": ok(historico([LINHA])),
};
