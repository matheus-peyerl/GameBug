import { zodResolver } from "@hookform/resolvers/zod";
import { type EmailRequest, emailRequestSchema, type ForgotResponse } from "@gamebug/shared";
import { router } from "expo-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { FormField } from "@/ui/FormField";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";

export default function EsqueciSenha() {
  const { api } = useAuth();
  const [mensagem, setMensagem] = useState<string | null>(null);
  const { control, handleSubmit, getValues } = useForm<EmailRequest>({
    resolver: zodResolver(emailRequestSchema),
    defaultValues: { email: "" },
  });
  const pedir = useAction(async (corpo: EmailRequest) => {
    setMensagem(null);
    setMensagem((await api.post<ForgotResponse>("/auth/password/forgot", corpo)).mensagem);
  });

  return (
    <Screen titulo={t.esqueci.titulo}>
      <BackButton />
      <Texto fraco>{t.esqueci.instrucao}</Texto>
      <FormField control={control} nome="email" rotulo={t.esqueci.email} keyboardType="email-address" />
      {pedir.erro !== null && <Notice tipo="erro" texto={errorMessage(pedir.erro)} />}
      {mensagem !== null && <Notice tipo="sucesso" texto={mensagem} />}
      <Button
        rotulo={t.esqueci.enviar}
        ocupado={pedir.ocupado}
        onPress={() => void handleSubmit(pedir.executar)()}
      />
      <Button
        tipo="link"
        rotulo={t.esqueci.jaTenhoCodigo}
        onPress={() => router.push({ pathname: "/redefinir-senha", params: { email: getValues("email") } })}
      />
      <Button tipo="link" rotulo={t.inbox.titulo} onPress={() => router.push("/inbox")} />
    </Screen>
  );
}
