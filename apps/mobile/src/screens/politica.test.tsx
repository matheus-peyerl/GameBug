import { MOBILE_LOCATOR_POLICY } from "@gamebug/shared";
import { screen, waitFor } from "@testing-library/react-native";
import { mockApi } from "../../test/api";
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

const NOSSOS = /^(servidor|login|cadastro|confirmar|esqueci|redefinir|inbox|inicio|conta|sobre|aba)/;

describe("identificadores das telas do app", () => {
  test.each(Object.entries(MOBILE_LOCATOR_POLICY).filter(([tela]) => tela !== "abas"))(
    "%s: %s",
    async (tela, classe) => {
      const logado = tela === "inicio" || tela === "conta";
      mockApi({ ...LOGIN, [`GET /inbox/${EMAIL.id}`]: ok({ ...EMAIL, lido: true }) });
      const rota = `/${tela.replace("[id]", EMAIL.id)}`;
      await abrir(rota, { logado });
      await waitFor(() => expect(screen).toHavePathname(rota));
      await screen.findAllByRole("header");
      const ids = testIDs().filter((id) => NOSSOS.test(id));
      if (classe === "sem_nada") expect(ids).toEqual([]);
      else expect(ids.length).toBeGreaterThan(0);
    },
  );
});
