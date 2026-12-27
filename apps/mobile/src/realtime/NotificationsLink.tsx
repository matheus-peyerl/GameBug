import { router } from "expo-router";
import { t } from "@/i18n/pt-BR";
import { Button } from "@/ui/Button";
import { useNotifications } from "./useNotifications";

/** Leva à central, com o contador de não lidas. */
export function NotificationsLink({ testID }: { readonly testID?: string }) {
  const n = useNotifications().lista?.nao_lidas ?? 0;
  return (
    <Button
      tipo="link"
      rotulo={n > 0 ? t.notificacoes.com(n) : t.notificacoes.titulo}
      nomeAcessivel={
        n > 0 ? `${t.notificacoes.titulo}, ${t.notificacoes.naoLidas(n)}` : t.notificacoes.titulo
      }
      onPress={() => router.push("/notificacoes")}
      {...(testID === undefined ? {} : { testID })}
    />
  );
}
