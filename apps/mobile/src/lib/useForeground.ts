import { useEffect, useState } from "react";
import { AppState } from "react-native";

/** false enquanto o app está em segundo plano. */
export function useForeground(): boolean {
  const [ativo, setAtivo] = useState(AppState.currentState !== "background");
  useEffect(() => {
    const escuta = AppState.addEventListener("change", (s) => setAtivo(s !== "background"));
    return () => escuta.remove();
  }, []);
  return ativo;
}
