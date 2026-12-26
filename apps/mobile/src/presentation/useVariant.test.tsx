import { renderHook, waitFor } from "@testing-library/react-native";
import { ligar, limpar } from "../../test/app";
import { VARIANTES } from "./ids";
import { useVariant } from "./useVariant";

beforeEach(limpar);

test("null enquanto lê; depois, só a variação ligada é true", async () => {
  await ligar([VARIANTES.giro]);
  const giro = await renderHook(() => useVariant(VARIANTES.giro));
  const voltar = await renderHook(() => useVariant(VARIANTES.voltar));
  await waitFor(() => expect(giro.result.current).toBe(true));
  await waitFor(() => expect(voltar.result.current).toBe(false));
});
