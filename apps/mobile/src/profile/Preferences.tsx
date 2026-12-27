import type { PreferenceKey, Profile } from "@gamebug/shared";
import { View } from "react-native";
import { t } from "@/i18n/pt-BR";
import { Notice } from "@/ui/Notice";
import { SwitchRow } from "@/ui/SwitchRow";
import { Subtitulo } from "@/ui/Texto";
import { usePreference } from "./usePreference";

const LINHAS: readonly { chave: PreferenceKey; rotulo: string; testID: string }[] = [
  { chave: "ofertas_email", rotulo: t.perfil.prefOfertas, testID: "perfil-ofertas" },
  { chave: "avisos", rotulo: t.perfil.prefAvisos, testID: "perfil-avisos" },
  { chave: "esconder_18", rotulo: t.perfil.prefEsconder18, testID: "perfil-esconder-18" },
];

export function Preferences({ perfil }: { readonly perfil: Profile }) {
  return (
    <View>
      <Subtitulo>{t.perfil.preferencias}</Subtitulo>
      {LINHAS.map((l) => (
        <Preferencia key={l.chave} perfil={perfil} {...l} />
      ))}
    </View>
  );
}

function Preferencia(p: { perfil: Profile; chave: PreferenceKey; rotulo: string; testID: string }) {
  const { ligado, ocupado, falhou, mudar } = usePreference(p.perfil, p.chave);
  return (
    <>
      <SwitchRow rotulo={p.rotulo} ligado={ligado} desativado={ocupado} onChange={mudar} testID={p.testID} />
      {falhou && <Notice tipo="erro" texto={t.perfil.erroPreferencia} />}
    </>
  );
}
