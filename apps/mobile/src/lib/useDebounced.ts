import { useEffect, useState } from "react";

/** O valor, só depois de `ms` sem mudar. */
export function useDebounced<T>(valor: T, ms: number): T {
  const [parado, setParado] = useState(valor);
  useEffect(() => {
    const id = setTimeout(() => setParado(valor), ms);
    return () => clearTimeout(id);
  }, [valor, ms]);
  return parado;
}
