import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Cart, InboxMessage, MeResponse } from "@gamebug/shared";
import { renderRouter } from "expo-router/testing-library";
import { createHash } from "node:crypto";
import { saveFlags } from "../src/presentation/flags";
import { sessionStore } from "../src/auth/session-store";
import type { Falsa } from "./api";

export const SERVIDOR = "http://10.0.2.2:8180";
export const SESSAO = { servidor: SERVIDOR, access: "acesso-1", refresh: "renova-1" };

export const ME: MeResponse = {
  usuario: {
    login: "qa_user",
    nome: "qa_user",
    tipo: "pre_cadastrado",
    nome_exibicao: "qa_user",
    tem_avatar: false,
  },
  sessao: {
    id: "6f1f8c55-6a0e-4f5e-9d6b-1c2d3e4f5a6b",
    inicio: "2026-01-10T12:00:00.000Z",
    expira_em: "2026-01-10T14:00:00.000Z",
    agora: "2026-01-10T12:05:00.000Z",
    seed: null,
  },
};
export const ok = (body: unknown): Falsa => ({ status: 200, body });
/** Carrinho como o servidor devolve; os totais são os que o teste mandar. */
export const carrinho = (itens: Cart["itens"], extra: Partial<Cart> = {}): Cart => ({
  itens,
  quantidade: itens.length,
  subtotal: 0,
  cupom: null,
  desconto_cupom: 0,
  total: 0,
  aviso_cupom: null,
  agora: "2026-01-10T12:05:00.000Z",
  ...extra,
});
export const LOGIN = {
  "POST /auth/login": ok({
    access_token: "acesso-1",
    token_type: "Bearer",
    expira_em: "2026-01-10T12:15:00.000Z",
    refresh_token: "renova-1",
  }),
  "GET /session/flags": ok({ nonce: "n", tokens: [] }),
  "GET /auth/me": ok(ME),
  "GET /cart": ok(carrinho([])),
  "GET /notifications": ok({ itens: [], nao_lidas: 0 }),
  // Um canal aberto em que nada chega.
  "GET /notifications/stream": () => new Promise<Falsa>(() => undefined),
};
export const EMAIL: InboxMessage = {
  id: "0b7c2f4e-2d1a-4c3b-9e8f-1a2b3c4d5e6f",
  para: "qa+1@exemplo.test",
  assunto: "Confirme seu cadastro no GameBug",
  corpo_texto: "Olá, Ana!\n\nCódigo: 482913",
  corpo_html: "<p>html do servidor</p>",
  links: ["http://localhost:8180/confirmar?token=tok-1"],
  codigo: "482913",
  enviado_em: "2026-01-10T12:00:00.000Z",
  lido: false,
};

/** Liga variações de apresentação, como o `GET /session/flags` do login faria. */
export async function ligar(variantes: readonly string[]) {
  const tokens = variantes.map((id) => createHash("sha256").update(`n:${id}`).digest("hex").slice(0, 16));
  await saveFlags({ nonce: "n", tokens });
}

export async function limpar() {
  await AsyncStorage.clear();
  await sessionStore.apagar();
}

/** Abre o app já com o servidor escolhido e, se pedido, com uma sessão guardada. */
export async function abrir(
  rota = "/",
  { logado = false, variantes = [] }: { logado?: boolean; variantes?: readonly string[] } = {},
) {
  if (variantes.length > 0) await ligar(variantes);
  await AsyncStorage.setItem("gb_servidor", SERVIDOR);
  if (logado) await sessionStore.gravar(SESSAO);
  return renderRouter("./app", { initialUrl: rota });
}
