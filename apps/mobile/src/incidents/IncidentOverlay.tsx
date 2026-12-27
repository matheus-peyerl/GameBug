import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { useTopNotice } from "@/realtime/TopNotices";
import { Button } from "@/ui/Button";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";
import { type Indisponivel, ouvirIndisponivel } from "./unavailable";

/** Limites da espera entre as tentativas, em segundos. */
const ESPERA_MIN_S = 2;
const ESPERA_MAX_S = 10;
const daqui = (segundos: number) =>
  Date.now() + Math.min(ESPERA_MAX_S, Math.max(ESPERA_MIN_S, segundos)) * 1000;

interface Aviso extends Pick<Indisponivel, "motivo" | "detail"> {
  /** Hora da próxima tentativa. */
  readonly prazo: number;
}

/**
 * Aviso de tela inteira enquanto o GameBug está fora do ar ou em manutenção. A tela de baixo continua montada,
 * com o que foi digitado. Tenta de novo sozinho no tempo do `Retry-After` e, na volta, relê os dados.
 */
export function IncidentOverlay() {
  const { api, recarregar } = useAuth();
  const client = useQueryClient();
  const avisar = useTopNotice();
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [agora, setAgora] = useState(() => Date.now());
  const tentando = useRef(false);

  useEffect(
    () =>
      ouvirIndisponivel(({ motivo, detail, retryAfter }) => {
        const prazo = daqui(retryAfter);
        // Outros 503 com o aviso aberto só podem adiantar a próxima tentativa, nunca adiá-la.
        setAviso((a) => ({
          motivo,
          detail,
          prazo: a && a.prazo > Date.now() ? Math.min(a.prazo, prazo) : prazo,
        }));
      }),
    [],
  );

  const tentar = useCallback(async () => {
    if (tentando.current) return;
    tentando.current = true;
    try {
      await api.get("/auth/me");
    } catch (e) {
      // Sessão encerrada também é resposta: o servidor voltou.
      if (!(e instanceof ApiError && e.status === 401)) {
        setAviso((a) => a && (a.prazo > Date.now() ? a : { ...a, prazo: daqui(0) }));
        return;
      }
    } finally {
      tentando.current = false;
    }
    setAviso(null);
    void recarregar();
    void client.invalidateQueries();
    avisar({ titulo: t.incidentes.voltou, geral: true });
  }, [api, avisar, client, recarregar]);

  const prazo = aviso?.prazo;
  useEffect(() => {
    if (prazo === undefined) return;
    setAgora(Date.now());
    const contagem = setInterval(() => setAgora(Date.now()), 1000);
    const vez = setTimeout(() => void tentar(), Math.max(0, prazo - Date.now()));
    return () => {
      clearInterval(contagem);
      clearTimeout(vez);
    };
  }, [prazo, tentar]);

  if (!aviso) return null;
  return (
    // O Voltar do Android não fecha: por trás do aviso nada funciona.
    <Modal testID="incidente" animationType="fade" onRequestClose={() => undefined}>
      <View accessibilityViewIsModal style={estilos.tela}>
        <Text accessibilityRole="header" accessibilityLiveRegion="assertive" style={estilos.titulo}>
          {t.incidentes.titulo[aviso.motivo]}
        </Text>
        <Texto>{aviso.detail}</Texto>
        <Texto fraco>{t.incidentes.tentaremos(Math.max(0, Math.ceil((aviso.prazo - agora) / 1000)))}</Texto>
        <Button rotulo={t.incidentes.tentarDeNovo} onPress={() => void tentar()} />
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  tela: {
    flex: 1,
    justifyContent: "center",
    gap: espaco.m,
    padding: espaco.g,
    backgroundColor: cores.fundo,
  },
  titulo: { color: cores.titulo, fontSize: 24, fontWeight: "700" },
});
