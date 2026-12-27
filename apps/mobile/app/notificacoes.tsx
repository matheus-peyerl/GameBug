import type { AppNotification } from "@gamebug/shared";
import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, Text } from "react-native";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { useForeground } from "@/lib/useForeground";
import { useRefocus } from "@/lib/useRefocus";
import { VARIANTES } from "@/presentation/ids";
import { useVariant } from "@/presentation/useVariant";
import { pedirPermissaoUmaVez } from "@/realtime/system";
import { useNotifications } from "@/realtime/useNotifications";
import { useSessionNow } from "@/realtime/useSessionNow";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";

const n = t.notificacoes;

export default function Notificacoes() {
  const { status, recarregar } = useAuth();
  const { lista, erro, reler, marcarTodas, abrir } = useNotifications();
  const espera = useVariant(VARIANTES.permissao);
  const agora = useSessionNow();
  const aberto = useForeground();
  const logado = status === "logado";
  /** null: ainda não se sabe. */
  const [permitida, setPermitida] = useState<boolean | null>(null);

  // Volta das configurações do Android com a permissão talvez mudada.
  useEffect(() => {
    if (!aberto || !logado) return;
    let vivo = true;
    void pedirPermissaoUmaVez()
      .catch(() => false)
      .then((v) => vivo && setPermitida(v));
    return () => {
      vivo = false;
    };
  }, [aberto, logado]);
  // "Há N minutos" segue o relógio da sessão, que anda fora do app.
  useEffect(() => {
    if (logado) void recarregar();
  }, [logado, recarregar]);
  const relerTudo = () => Promise.all([reler(), recarregar()]);
  useRefocus(relerTudo);

  if (!logado) return <Redirect href="/login" />;
  const parada = espera === null || (espera && permitida !== true);
  const pronta = parada ? undefined : lista;
  return (
    <Screen titulo={n.titulo} aoAtualizar={relerTudo}>
      <BackButton />
      {permitida === false && !parada && (
        <>
          <Notice tipo="info" texto={n.semPermissao} />
          <Button tipo="link" rotulo={n.abrirConfiguracoes} onPress={() => void Linking.openSettings()} />
        </>
      )}
      {!pronta && (parada || erro === null) && <Texto fraco>{n.carregando}</Texto>}
      {!pronta && !parada && erro !== null && (
        <>
          <Notice tipo="erro" texto={n.erro} />
          <Button rotulo={t.tentarDeNovo} onPress={() => void reler()} />
        </>
      )}
      {pronta !== undefined && pronta.nao_lidas > 0 && (
        <>
          <Texto testID="notificacoes-contador">{n.naoLidas(pronta.nao_lidas)}</Texto>
          <Button
            tipo="link"
            rotulo={n.marcarTodas}
            testID="notificacoes-marcar-todas"
            onPress={marcarTodas}
          />
        </>
      )}
      {pronta?.itens.length === 0 && <Texto testID="notificacoes-vazio">{n.vazio}</Texto>}
      {pronta?.itens.map((x) => (
        <Item key={x.id} aviso={x} agora={agora} onPress={() => abrir(x.id, x.link)} />
      ))}
    </Screen>
  );
}

function Item(p: { readonly aviso: AppNotification; readonly agora: number; readonly onPress: () => void }) {
  const { titulo, mensagem, lida, criada_em } = p.aviso;
  const ha = n.ha(Math.max(0, Math.floor((p.agora - Date.parse(criada_em)) / 60_000)));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[...(lida ? [] : [n.naoLida]), titulo, mensagem.replace(/\.$/, ""), ha].join(". ")}
      testID="notificacao-item"
      onPress={p.onPress}
      style={[estilos.item, !lida && estilos.naoLida]}
    >
      <Text style={estilos.titulo}>{titulo}</Text>
      <Texto>{mensagem}</Texto>
      <Texto fraco>{ha}</Texto>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  item: { gap: 4, padding: espaco.m, borderWidth: 1, borderColor: cores.borda, borderRadius: 8 },
  naoLida: { borderColor: cores.link, backgroundColor: cores.painel },
  titulo: { color: cores.titulo, fontSize: 16, fontWeight: "600" },
});
