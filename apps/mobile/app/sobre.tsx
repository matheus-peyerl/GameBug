import Constants from "expo-constants";
import { router } from "expo-router";
import { t } from "@/i18n/pt-BR";
import { useServer } from "@/server/ServerProvider";
import { SERVIDOR_PADRAO } from "@/server/url";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Screen } from "@/ui/Screen";
import { Dado, Texto } from "@/ui/Texto";

export default function Sobre() {
  const { url } = useServer();
  return (
    <Screen titulo={t.sobre.titulo}>
      <BackButton />
      <Texto>{t.app.slogan}</Texto>
      <Texto>{t.aviso.treino}</Texto>
      <Dado rotulo={t.sobre.versao} valor={Constants.expoConfig?.version ?? ""} />
      <Dado rotulo={t.sobre.servidor} valor={url ?? SERVIDOR_PADRAO} />
      <Button tipo="link" rotulo={t.termos.titulo} onPress={() => router.push("/termos")} />
    </Screen>
  );
}
