import { useEffect, useState } from "react";
import { hasVariant } from "./flags";

/**
 * Se a variação `id` está ligada na sessão; `null` enquanto lê (espere por ela antes de agir).
 * Quem fica montado entre um login e outro passa a `sessao`, para ler de novo a cada troca.
 */
export function useVariant(id: string, sessao?: string): boolean | null {
  const [ligada, setLigada] = useState<boolean | null>(null);
  useEffect(() => {
    let vivo = true;
    void hasVariant(id)
      .catch(() => false)
      .then((v) => vivo && setLigada(v));
    return () => {
      vivo = false;
    };
  }, [id, sessao]);
  return ligada;
}
