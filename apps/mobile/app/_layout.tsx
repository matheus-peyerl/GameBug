import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { errorMessage } from "@/api/errors";
import { AuthProvider, useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { Banners } from "@/incidents/Banners";
import { ConnectionProvider, useConnected } from "@/incidents/Connection";
import { IncidentOverlay } from "@/incidents/IncidentOverlay";
import { useAction } from "@/lib/useAction";
import { VARIANTES } from "@/presentation/ids";
import { useVariant } from "@/presentation/useVariant";
import { QueryProvider } from "@/query/QueryProvider";
import { NotificationsProvider } from "@/realtime/NotificationsProvider";
import { TopNotices, TopNoticesProvider } from "@/realtime/TopNotices";
import { ServerProvider } from "@/server/ServerProvider";
import { ServerScreen } from "@/server/ServerScreen";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { SnackbarProvider } from "@/ui/Snackbar";
import { Texto } from "@/ui/Texto";
import { cores } from "@/ui/theme";

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <ServerProvider>
          <AuthProvider>
            <QueryProvider>
              <SnackbarProvider>
                <TopNoticesProvider>
                  <ConnectionProvider>
                    <NotificationsProvider>
                      <Telas />
                      <IncidentOverlay />
                    </NotificationsProvider>
                  </ConnectionProvider>
                </TopNoticesProvider>
              </SnackbarProvider>
            </QueryProvider>
          </AuthProvider>
        </ServerProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Telas() {
  const { status, me } = useAuth();
  const limpa = useVariant(VARIANTES.semRede, me?.sessao.id);
  const vazia = !useConnected() && me !== null && limpa === true;
  return (
    <View style={[estilos.tudo, vazia && estilos.vazia]}>
      {!vazia && <Banners />}
      {/* Outro provider: com uma faixa em cima, as telas não somam de novo o espaço da barra de status. */}
      <SafeAreaProvider style={vazia && estilos.oculta}>
        {status === "carregando" ? (
          <Abertura />
        ) : (
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cores.fundo } }} />
        )}
        <TopNotices />
      </SafeAreaProvider>
    </View>
  );
}

const estilos = StyleSheet.create({
  tudo: { flex: 1, backgroundColor: cores.fundo },
  vazia: { backgroundColor: "#ffffff" },
  oculta: { display: "none" },
});

/** Abertura com sessão guardada: confere no servidor e, sem conexão, oferece tentar de novo ou trocar de servidor. */
function Abertura() {
  const { erroAbertura, recarregar } = useAuth();
  const { executar, ocupado } = useAction(recarregar);
  const [servidor, setServidor] = useState(false);
  const fechar = () => setServidor(false);

  if (servidor) {
    return (
      <ServerScreen
        aoVoltar={fechar}
        aoGuardar={() => {
          fechar();
          void executar();
        }}
      />
    );
  }
  return (
    <Screen titulo={t.app.nome}>
      {erroAbertura === null ? (
        <Texto fraco>{t.auth.carregando}</Texto>
      ) : (
        <>
          <Notice tipo="erro" texto={errorMessage(erroAbertura)} />
          <Button rotulo={t.tentarDeNovo} ocupado={ocupado} onPress={() => void executar()} />
          <Button tipo="link" rotulo={t.servidor.titulo} onPress={() => setServidor(true)} />
        </>
      )}
    </Screen>
  );
}
