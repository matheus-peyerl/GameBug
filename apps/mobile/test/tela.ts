import { act, screen } from "@testing-library/react-native";
import { Dimensions } from "react-native";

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
