import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";

export default function Inicio() {
  const { me } = useAuth();
  return (
    <Screen titulo={t.app.nome}>
      <Texto>{t.inicio.ola(me?.usuario.nome_exibicao ?? "")}</Texto>
      <Texto fraco>{t.app.slogan}</Texto>
      <Texto fraco>{t.inicio.emBreve}</Texto>
      <Texto fraco>{t.aviso.treino}</Texto>
    </Screen>
  );
}
