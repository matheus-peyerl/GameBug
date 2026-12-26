import { act } from "@testing-library/react-native";
import { Dimensions } from "react-native";

export const RETRATO = { width: 360, height: 800, scale: 1, fontScale: 1 };

/** Gira o aparelho. */
export const girar = (paisagem: boolean) =>
  act(() => {
    const janela = paisagem ? { ...RETRATO, width: 800, height: 360 } : RETRATO;
    Dimensions.set({ window: janela, screen: janela });
  });
