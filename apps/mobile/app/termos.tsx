import { useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { WebView } from "react-native-webview";
import { t } from "@/i18n/pt-BR";
import { goBack } from "@/lib/navigation";
import { useServer } from "@/server/ServerProvider";
import { SERVIDOR_PADRAO } from "@/server/url";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { cores } from "@/ui/theme";

/** Página web do servidor dentro do app: "Li e entendi", na página, avisa o app, que volta. */
export default function Termos() {
  const { url } = useServer();
  const [falhou, setFalhou] = useState(false);
  const entendido = useRef(false);
  const falhar = () => setFalhou(true);
  const servidor = url ?? SERVIDOR_PADRAO;
  return (
    <Screen titulo={t.termos.titulo} fixa>
      <BackButton />
      {falhou ? (
        <>
          <Notice tipo="erro" texto={t.termos.erro} />
          <Button rotulo={t.tentarDeNovo} onPress={() => setFalhou(false)} />
        </>
      ) : (
        <WebView
          source={{ uri: `${servidor}/termos.html` }}
          originWhitelist={[servidor]}
          setSupportMultipleWindows={false}
          // Para ferramentas de automação trocarem para o contexto da página.
          webviewDebuggingEnabled
          onMessage={(e) => {
            if (e.nativeEvent.data !== "entendi" || entendido.current) return;
            entendido.current = true;
            goBack();
          }}
          onError={falhar}
          onHttpError={falhar}
          style={estilos.pagina}
        />
      )}
    </Screen>
  );
}

const estilos = StyleSheet.create({ pagina: { flex: 1, backgroundColor: cores.fundo } });
