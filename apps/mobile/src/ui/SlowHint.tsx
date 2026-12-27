import { useEffect, useState } from "react";
import { t } from "@/i18n/pt-BR";
import { Texto } from "./Texto";

const DEMORA_MS = 5000;

/** "Isso está demorando mais que o normal.", quando `ativo` passa de 5 s. */
export function SlowHint({ ativo }: { readonly ativo: boolean }) {
  const [lento, setLento] = useState(false);
  useEffect(() => {
    if (!ativo) return;
    const id = setTimeout(() => setLento(true), DEMORA_MS);
    return () => {
      clearTimeout(id);
      setLento(false);
    };
  }, [ativo]);
  return ativo && lento ? <Texto fraco>{t.incidentes.demorando}</Texto> : null;
}
