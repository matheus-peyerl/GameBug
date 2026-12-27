import { router } from "expo-router";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { NotificationsLink } from "@/realtime/NotificationsLink";
import { Button } from "@/ui/Button";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";

export default function Inicio() {
  const { me } = useAuth();
  return (
    <Screen titulo={t.app.nome}>
      <Texto>{t.inicio.ola(me?.usuario.nome_exibicao ?? "")}</Texto>
      <Texto fraco>{t.app.slogan}</Texto>
      <Button rotulo={t.detalhe.verTodos} onPress={() => router.navigate("/jogos")} />
      <NotificationsLink />
      <Texto fraco>{t.aviso.treino}</Texto>
    </Screen>
  );
}
