import { useEffect, useState } from "react";
import { hasVariant } from "./flags";

/** Se a variação `id` está ligada na sessão; `null` enquanto lê (espere por ela antes de agir). */
export function useVariant(id: string): boolean | null {
  const [ligada, setLigada] = useState<boolean | null>(null);
  useEffect(() => {
    let vivo = true;
    void hasVariant(id)
      .catch(() => false)
      .then((v) => vivo && setLigada(v));
    return () => {
      vivo = false;
    };
  }, [id]);
  return ligada;
}
