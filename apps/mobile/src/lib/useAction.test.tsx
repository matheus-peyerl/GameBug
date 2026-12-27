import { act, renderHook } from "@testing-library/react-native";
import { useAction } from "./useAction";

describe("useAction", () => {
  test("dois toques no mesmo instante executam uma vez só; depois pode de novo", async () => {
    let soltar = () => {};
    const acao = jest.fn(() => new Promise<void>((r) => (soltar = r)));
    const { result } = await renderHook(() => useAction(acao));
    await act(() => {
      void result.current.executar();
      void result.current.executar();
    });
    expect(acao).toHaveBeenCalledTimes(1);
    expect(result.current.ocupado).toBe(true);
    await act(() => soltar());
    expect(result.current.ocupado).toBe(false);
    await act(() => void result.current.executar());
    expect(acao).toHaveBeenCalledTimes(2);
  });

  test("a falha fica em erro até a próxima tentativa", async () => {
    const falha = new Error("x");
    const acao = jest.fn().mockRejectedValueOnce(falha).mockResolvedValueOnce(undefined);
    const { result } = await renderHook(() => useAction(acao));
    await act(() => result.current.executar());
    expect(result.current.erro).toBe(falha);
    await act(() => result.current.executar());
    expect(result.current.erro).toBeNull();
  });
});
