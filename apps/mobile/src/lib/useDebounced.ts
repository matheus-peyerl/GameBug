import { useEffect, useState } from "react";

/** O valor, só depois de `ms` sem mudar, e como trocá-lo na hora, sem a espera. */
export function useDebounced<T>(valor: T, ms: number): readonly [T, (agora: T) => void] {
  const [parado, setParado] = useState(valor);
  useEffect(() => {
    const id = setTimeout(() => setParado(valor), ms);
    return () => clearTimeout(id);
  }, [valor, ms]);
  return [parado, setParado];
}
