import type { InboxMessage } from "@gamebug/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, Pressable } from "react-native";
import { ApiError } from "@/api/client";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { internalRoute } from "@/inbox/links";
import { formatDateTime } from "@/lib/dates";
import { useAction } from "@/lib/useAction";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Dado, Texto } from "@/ui/Texto";

function abrirLink(link: string): void {
  const interna = internalRoute(link);
  if (interna) router.push({ pathname: `/${interna.tela}`, params: { token: interna.token } });
  else void Linking.openURL(link).catch(() => undefined);
}

/** Uma mensagem da caixa simulada. O corpo é mostrado como texto, nunca como HTML do servidor. */
export default function Mensagem() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api } = useAuth();
  const [msg, setMsg] = useState<InboxMessage | null>(null);

  const ler = useCallback(async () => {
    const rota = `/inbox/${encodeURIComponent(id)}` as const;
    const m = await api.get<InboxMessage>(rota);
    setMsg(m);
    if (!m.lido) await api.post(`${rota}/read`).catch(() => undefined);
  }, [api, id]);
  const { executar, erro } = useAction(ler);
  useEffect(() => void executar(), [executar]);

  const naoExiste = erro instanceof ApiError && erro.status === 404;
  return (
    <Screen titulo={msg?.assunto ?? t.inbox.titulo}>
      <BackButton />
      {erro !== null && (
        <>
          <Notice tipo="erro" texto={naoExiste ? t.inbox.naoEncontrado : errorMessage(erro)} />
          {!naoExiste && <Button rotulo={t.tentarDeNovo} onPress={() => void executar()} />}
        </>
      )}
      {!msg && erro === null && <Texto fraco>{t.inbox.carregando}</Texto>}
      {msg && (
        <>
          <Dado rotulo={t.inbox.de} valor={t.inbox.remetente} />
          <Dado rotulo={t.inbox.para} valor={msg.para} />
          <Dado rotulo={t.inbox.recebido} valor={formatDateTime(msg.enviado_em)} />
          {msg.codigo !== null && <Dado rotulo={t.inbox.codigo} valor={msg.codigo} />}
          <Texto>{msg.corpo_texto}</Texto>
          {msg.links.map((link) => (
            <Pressable
              key={link}
              accessibilityRole="link"
              accessibilityLabel={link}
              onPress={() => abrirLink(link)}
            >
              <Texto>{link}</Texto>
            </Pressable>
          ))}
        </>
      )}
    </Screen>
  );
}
