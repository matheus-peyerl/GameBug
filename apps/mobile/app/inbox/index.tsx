import { emailSchema, type InboxMessage } from "@gamebug/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { formatDateTime } from "@/lib/dates";
import { useAction } from "@/lib/useAction";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";

export default function CaixaDeEmail() {
  const { api } = useAuth();
  const [texto, setTexto] = useState("");
  const [invalido, setInvalido] = useState(false);
  const [para, setPara] = useState<string | null>(null);
  const [mensagens, setMensagens] = useState<InboxMessage[] | null>(null);

  const buscar = useCallback(
    async (email: string) =>
      setMensagens(await api.get<InboxMessage[]>(`/inbox?to=${encodeURIComponent(email)}`)),
    [api],
  );
  const { executar, ocupado, erro } = useAction(buscar);

  // Relê ao voltar de uma mensagem (que passou a lida).
  useFocusEffect(
    useCallback(() => {
      if (para !== null) void executar(para);
    }, [para, executar]),
  );

  const ver = () => {
    const email = texto.trim();
    const valido = emailSchema.safeParse(email).success;
    setInvalido(!valido);
    setMensagens(null);
    if (!valido) return setPara(null);
    if (email === para) void executar(email);
    else setPara(email);
  };

  return (
    <Screen titulo={t.inbox.titulo}>
      <BackButton />
      <Texto fraco>{t.inbox.aviso}</Texto>
      <Field
        rotulo={t.inbox.destinatario}
        keyboardType="email-address"
        value={texto}
        onChangeText={setTexto}
        erro={invalido ? t.inbox.emailInvalido : undefined}
      />
      <Button rotulo={t.inbox.ver} ocupado={ocupado} onPress={ver} />
      {erro !== null && <Notice tipo="erro" texto={errorMessage(erro)} />}
      {ocupado && mensagens === null && <Texto fraco>{t.inbox.carregando}</Texto>}
      {mensagens?.length === 0 && <Texto>{t.inbox.vazio}</Texto>}
      {mensagens?.map((m) => {
        const linhas = [
          m.assunto,
          t.inbox.remetente,
          formatDateTime(m.enviado_em),
          m.lido ? t.inbox.lido : t.inbox.naoLido,
        ];
        return (
          <Pressable
            key={m.id}
            accessibilityRole="button"
            accessibilityLabel={linhas.join(", ")}
            style={estilos.item}
            onPress={() => router.push({ pathname: "/inbox/[id]", params: { id: m.id } })}
          >
            <Texto>{m.assunto}</Texto>
            <Texto fraco>{linhas.slice(1).join(" · ")}</Texto>
          </Pressable>
        );
      })}
    </Screen>
  );
}

const estilos = StyleSheet.create({
  item: {
    padding: espaco.m,
    gap: 4,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
    backgroundColor: cores.painel,
  },
});
