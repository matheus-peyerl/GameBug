import { type ReactNode, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { t } from "@/i18n/pt-BR";
import { useIncidentEvent } from "@/realtime/NotificationsProvider";
import { cores, espaco } from "@/ui/theme";
import { useConnected } from "./Connection";

/** Segundos até a manutenção avisada começar; 0 sem aviso ou já começada. */
function useMaintenance(): number {
  const evento = useIncidentEvent();
  const inicio =
    evento?.tipo === "manutencao" && evento.status === "avisado" ? Date.parse(evento.inicio) : null;
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (inicio === null) return;
    setAgora(Date.now());
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [inicio]);
  return inicio === null ? 0 : Math.max(0, Math.ceil((inicio - agora) / 1000));
}

/** Faixas fixas no topo de todas as telas: sem internet e manutenção avisada. */
export function Banners() {
  const { top } = useSafeAreaInsets();
  const conectado = useConnected();
  const segundos = useMaintenance();
  if (conectado && segundos === 0) return null;
  return (
    <View style={[estilos.area, { paddingTop: top }]}>
      {!conectado && <Faixa anunciar>{t.incidentes.semInternet}</Faixa>}
      {segundos > 0 && <Faixa>{t.incidentes.manutencaoEm(segundos)}</Faixa>}
    </View>
  );
}

function Faixa({
  children,
  anunciar = false,
}: {
  readonly children: ReactNode;
  readonly anunciar?: boolean;
}) {
  return (
    <Text accessibilityLiveRegion={anunciar ? "polite" : "none"} style={estilos.faixa}>
      {children}
    </Text>
  );
}

const estilos = StyleSheet.create({
  // Fundo escuro: os ícones da barra de status são claros.
  area: { backgroundColor: cores.painel, borderBottomWidth: 1, borderBottomColor: cores.aviso },
  faixa: { padding: espaco.p, textAlign: "center", color: cores.aviso, fontSize: 14, fontWeight: "600" },
});
