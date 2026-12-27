import { useEffect, useState } from "react";
import { useAuth } from "@/auth/AuthProvider";

const PASSO_MS = 30_000;

/** Relógio da sessão em ms: a última hora lida do servidor, andando com o tempo real desde então. */
export function useSessionNow(): number {
  const agora = useAuth().me?.sessao.agora;
  const [passou, setPassou] = useState(0);
  useEffect(() => {
    const lidoEm = Date.now();
    setPassou(0);
    const id = setInterval(() => setPassou(Date.now() - lidoEm), PASSO_MS);
    return () => clearInterval(id);
  }, [agora]);
  return agora === undefined ? 0 : Date.parse(agora) + passou;
}
