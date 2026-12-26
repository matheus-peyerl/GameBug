import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { errorMessage } from "@/api/errors";
import { AuthProvider, useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { ServerProvider } from "@/server/ServerProvider";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";
import { cores } from "@/ui/theme";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <ServerProvider>
        <AuthProvider>
          <Telas />
        </AuthProvider>
      </ServerProvider>
    </SafeAreaProvider>
  );
}

function Telas() {
  const { status } = useAuth();
  if (status === "carregando") return <Abertura />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cores.fundo } }} />;
}

/** Abertura com sessão guardada: confere no servidor e, sem conexão, oferece tentar de novo. */
function Abertura() {
  const { erroAbertura, recarregar } = useAuth();
  const { executar, ocupado } = useAction(recarregar);
  return (
    <Screen titulo={t.app.nome}>
      {erroAbertura === null ? (
        <Texto fraco>{t.auth.carregando}</Texto>
      ) : (
        <>
          <Notice tipo="erro" texto={errorMessage(erroAbertura)} />
          <Button rotulo={t.tentarDeNovo} ocupado={ocupado} onPress={() => void executar()} />
        </>
      )}
    </Screen>
  );
}
