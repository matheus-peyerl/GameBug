import { act, screen } from "@testing-library/react-native";
import { addNetworkStateListener } from "expo-network";
import { AppState, Dimensions } from "react-native";

export const RETRATO = { width: 360, height: 800, scale: 1, fontScale: 1 };

/** Gira o aparelho. */
export const girar = (paisagem: boolean) =>
  act(() => {
    const janela = paisagem ? { ...RETRATO, width: 800, height: 360 } : RETRATO;
    Dimensions.set({ window: janela, screen: janela });
  });

/** Puxa a tela para baixo. O `RefreshControl` dos testes não guarda o evento: ele vem da lista. */
export async function puxar() {
  const [rolagem] = screen.container.queryAll((e) => e.props.refreshControl !== undefined);
  const { props } = rolagem?.props.refreshControl as { props: { onRefresh: () => void } };
  await act(() => props.onRefresh());
}

/** Liga ou desliga a conexão do aparelho (modo avião). */
export const conexao = (ligada: boolean) =>
  act(async () => {
    for (const [ouvir] of (addNetworkStateListener as jest.Mock).mock.calls) {
      (ouvir as (e: object) => void)({ isConnected: ligada });
    }
    await Promise.resolve();
  });

/** Observa o estado do app; chame antes de abrir. Devolve quem o manda para o segundo plano e traz de volta. */
export function segundoPlano() {
  const escuta = jest.spyOn(AppState, "addEventListener");
  return (estado: "active" | "background") =>
    act(async () => {
      for (const [evento, ouvir] of escuta.mock.calls) {
        if (evento === "change") (ouvir as (s: string) => void)(estado);
      }
      await Promise.resolve();
    });
}
