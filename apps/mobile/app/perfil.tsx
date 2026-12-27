import { useQueryClient } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { useRefocus } from "@/lib/useRefocus";
import { AvatarPicker } from "@/profile/AvatarPicker";
import { History } from "@/profile/History";
import { PlayerCard } from "@/profile/PlayerCard";
import { Preferences } from "@/profile/Preferences";
import { ProfileForm } from "@/profile/ProfileForm";
import { FOTO, HISTORICO, useProfile } from "@/profile/useProfile";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";

export default function Perfil() {
  const { status } = useAuth();
  const { perfil, erro, reler } = useProfile();
  const client = useQueryClient();
  const relerTudo = () =>
    Promise.all([
      reler(),
      client.invalidateQueries({ queryKey: HISTORICO }),
      client.invalidateQueries({ queryKey: FOTO }),
    ]);
  useRefocus(relerTudo);

  if (status !== "logado") return <Redirect href="/login" />;
  return (
    <Screen titulo={t.perfil.titulo} aoAtualizar={relerTudo}>
      <BackButton />
      {!perfil && erro === null && <Texto fraco>{t.perfil.carregando}</Texto>}
      {!perfil && erro !== null && (
        <>
          <Notice tipo="erro" texto={t.perfil.erroCarregar} />
          <Button rotulo={t.tentarDeNovo} onPress={() => void reler()} />
        </>
      )}
      {perfil && (
        <>
          <PlayerCard perfil={perfil} />
          <AvatarPicker perfil={perfil} />
          <ProfileForm perfil={perfil} />
          <Preferences perfil={perfil} />
          <History />
        </>
      )}
    </Screen>
  );
}
