/** Classe de uma tela na política de localizadores. */
export type LocatorClass = "com_testid" | "sem_nada";

/**
 * Registro interno da política de localizadores (design geral, seção 5.5): cada tela é "com_testid" ou
 * "sem_nada". Não aparece na documentação pública. Telas "sem_nada" continuam acessíveis
 * (roles, labels e textos), mas não têm nenhum data-testid.
 */
export const LOCATOR_POLICY: Readonly<Record<string, LocatorClass>> = {
  "/login": "com_testid",
  "/cadastro": "com_testid",
  cabecalho: "com_testid",
  "/confirmar": "sem_nada",
  "/esqueci-senha": "sem_nada",
  "/redefinir-senha": "sem_nada",
  "/inbox": "sem_nada",
  "/inbox/:id": "sem_nada",
  "/minha-sessao": "sem_nada",
  "/perfil": "sem_nada",
  "/lista-de-desejos": "com_testid",
  "/jogos": "com_testid",
  "/jogos/:slug": "sem_nada",
  "/carrinho": "com_testid",
  "/checkout": "sem_nada",
  "/pedidos": "com_testid",
  "/pedidos/:id": "com_testid",
  "/assinatura": "com_testid",
  "/biblioteca": "sem_nada",
  "/jogar/:slug": "sem_nada",
  "/player/index.html": "sem_nada",
  "/": "sem_nada",
};

/**
 * A mesma política nas telas do app Android (design da Etapa 11, seção 7). "com_testid" vira `resource-id`
 * no Android; as telas "sem_nada" só têm textos e nomes acessíveis. `abas` é a barra de baixo.
 */
export const MOBILE_LOCATOR_POLICY: Readonly<Record<string, LocatorClass>> = {
  servidor: "com_testid",
  login: "com_testid",
  cadastro: "sem_nada",
  confirmar: "com_testid",
  "esqueci-senha": "sem_nada",
  "redefinir-senha": "com_testid",
  inbox: "sem_nada",
  "inbox/[id]": "sem_nada",
  inicio: "sem_nada",
  jogos: "sem_nada",
  "jogo/[slug]": "sem_nada",
  carrinho: "com_testid",
  checkout: "com_testid",
  pedidos: "com_testid",
  "pedido/[id]": "com_testid",
  biblioteca: "sem_nada",
  "jogar/[slug]": "sem_nada",
  assinatura: "com_testid",
  conta: "com_testid",
  perfil: "com_testid",
  "lista-de-desejos": "sem_nada",
  notificacoes: "com_testid",
  termos: "sem_nada",
  sobre: "sem_nada",
  abas: "sem_nada",
};
