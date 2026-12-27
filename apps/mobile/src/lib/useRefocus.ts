import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef } from "react";

/** Relê os dados a cada volta à tela (a primeira visita já os busca): o relógio da sessão anda fora do app. */
export function useRefocus(reler: () => unknown): void {
  const atual = useRef(reler);
  const visitada = useRef(false);
  useEffect(() => {
    atual.current = reler;
  }, [reler]);
  useFocusEffect(
    useCallback(() => {
      if (visitada.current) void atual.current();
      visitada.current = true;
    }, []),
  );
}
