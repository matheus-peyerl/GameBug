import type { PreferenceKey, Profile } from "@gamebug/shared";
import { useState } from "react";
import { useAction } from "@/lib/useAction";
import { useProfile } from "./useProfile";

/** Uma preferência que grava na hora: mostra o valor novo já no toque e, se falhar, volta ao salvo. */
export function usePreference(perfil: Profile, chave: PreferenceKey) {
  const { salvar } = useProfile();
  const [pedido, setPedido] = useState<boolean | null>(null);
  const [salvo, setSalvo] = useState(false);
  const acao = useAction(async (novo: boolean) => {
    setPedido(novo);
    setSalvo(false);
    try {
      await salvar({ preferencias: { [chave]: novo } });
      setSalvo(true);
    } finally {
      setPedido(null);
    }
  });
  return {
    ligado: pedido ?? perfil.preferencias[chave],
    ocupado: acao.ocupado,
    falhou: acao.erro !== null,
    salvo,
    mudar: (novo: boolean) => void acao.executar(novo),
  };
}
