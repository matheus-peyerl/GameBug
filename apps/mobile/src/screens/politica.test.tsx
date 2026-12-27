import { MOBILE_LOCATOR_POLICY } from "@gamebug/shared";
import { act, screen, waitFor } from "@testing-library/react-native";
import { mockApi } from "../../test/api";
import { PEDIDO, UM } from "../../test/compra";
import { ACESSO, assinatura, SEM_ASSINATURA } from "../../test/biblioteca";
import { CATALOGO, DETALHE } from "../../test/jogos";
import { desejos } from "../../test/desejos";
import { aviso } from "../../test/notificacoes";
import { PERFIL } from "../../test/perfil";
import { abrir, EMAIL, limpar, LOGIN, ok } from "../../test/app";

beforeEach(limpar);

/** Todos os testID que a tela aberta põe na árvore (as bibliotecas de navegação usam os próprios). */
function testIDs(): string[] {
  const achados = new Set<string>();
  const visitar = (no: unknown): void => {
    if (Array.isArray(no)) return no.forEach(visitar);
    const n = no as { props?: { testID?: string }; children?: unknown } | null;
    if (typeof n !== "object" || n === null) return;
    if (n.props?.testID) achados.add(n.props.testID);
    visitar(n.children);
  };
  visitar(screen.toJSON());
  return [...achados];
}

const NOSSOS =
  /^(jogos?|carrinho|checkout|pedidos?|servidor|login|cadastro|confirmar|esqueci|redefinir|inbox|inicio|conta|sobre|aba|perfil|historico|desejos?|notificac|termos|biblioteca|jogar|assinatura|plano|cobranca)/;

const LOGADAS = [
  "perfil",
  "lista-de-desejos",
  "notificacoes",
  "biblioteca",
  "jogar/[slug]",
  "assinatura",
  "inicio",
  "conta",
  "jogos",
  "jogo/[slug]",
  "carrinho",
  "checkout",
  "pedidos",
  "pedido/[id]",
];

describe("identificadores das telas do app", () => {
  test.each(Object.entries(MOBILE_LOCATOR_POLICY).filter(([tela]) => tela !== "abas"))(
    "%s: %s",
    async (tela, classe) => {
      const logado = LOGADAS.includes(tela);
      mockApi({
        ...LOGIN,
        ...CATALOGO,
        ...ACESSO,
        ...PERFIL,
        "GET /notifications": ok({ itens: [aviso(1)], nao_lidas: 1 }),
        "GET /wishlist": ok(desejos(1, 2)),
        "POST /library/3/play": ok({ jogo: DETALHE.slug, iniciado_em: "2026-01-10T12:05:00.000Z" }),
        ...SEM_ASSINATURA,
        "GET /subscription": ok(assinatura()),
        "GET /cart": ok(UM),
        "GET /orders": ok([]),
        [`GET /orders/${PEDIDO.id}`]: ok(PEDIDO),
        [`GET /games/${DETALHE.slug}`]: ok(DETALHE),
        [`GET /games/${DETALHE.slug}/reviews?pagina=1`]: ok({
          itens: [],
          pagina: 1,
          tamanho: 5,
          total: 0,
          total_paginas: 0,
        }),
        [`GET /inbox/${EMAIL.id}`]: ok({ ...EMAIL, lido: true }),
      });
      const rota = `/${tela.replace("inbox/[id]", `inbox/${EMAIL.id}`).replace("[id]", PEDIDO.id).replace("[slug]", DETALHE.slug)}`;
      await abrir(rota, { logado });
      await waitFor(() => expect(screen).toHavePathname(rota));
      await screen.findAllByRole("header");
      const nossos = () => testIDs().filter((id) => NOSSOS.test(id));
      if (classe === "com_testid") return waitFor(() => expect(nossos().length).toBeGreaterThan(0));
      // Dá tempo de o conteúdo chegar: sem isso, só a tela de "Carregando" seria conferida.
      await act(() => jest.advanceTimersByTimeAsync(500));
      expect(screen.queryByText("Carregando...")).toBeNull();
      expect(nossos()).toEqual([]);
    },
  );
});
