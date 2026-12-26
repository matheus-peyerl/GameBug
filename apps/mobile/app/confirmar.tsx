import { zodResolver } from "@hookform/resolvers/zod";
import { emailSchema } from "@gamebug/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { restartAt } from "@/lib/navigation";
import { useAction } from "@/lib/useAction";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { FormField } from "@/ui/FormField";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";

const formSchema = z.object({
  email: emailSchema,
  codigo: z.string().regex(/^\d{6}$/, "O código tem 6 dígitos."),
});
type Form = z.infer<typeof formSchema>;

export default function Confirmar() {
  const { api, status } = useAuth();
  const [confirmada, setConfirmada] = useState(false);
  const { email = "", token } = useLocalSearchParams<{ email?: string; token?: string }>();
  const { control, handleSubmit, trigger, getValues } = useForm<Form>({
    resolver: zodResolver(formSchema),
    defaultValues: { email, codigo: "" },
  });
  const enviar = useCallback(
    async (corpo: Form | { token: string }) => {
      await api.post("/auth/confirm", corpo);
      // Com login ativo não há tela de login para ir: o resultado aparece aqui mesmo.
      if (status === "logado") return setConfirmada(true);
      restartAt({ pathname: "/login", params: { confirmado: "1" } });
    },
    [api, status],
  );
  const { executar, ocupado, erro } = useAction(enviar);
  const reenviar = useAction(async () => {
    await api.post("/auth/confirm/resend", { email: getValues("email") });
    router.setParams({ reenviado: "1" });
  });
  const { reenviado } = useLocalSearchParams<{ reenviado?: string }>();

  // Aberta pelo link do e-mail: confirma sozinha.
  useEffect(() => {
    if (token) void executar({ token });
  }, [token, executar]);

  if (confirmada) {
    return (
      <Screen titulo={t.confirmar.titulo}>
        <BackButton />
        <Notice tipo="sucesso" texto={t.auth.contaConfirmada} />
      </Screen>
    );
  }
  return (
    <Screen titulo={t.confirmar.titulo}>
      <BackButton />
      <Texto fraco>{t.confirmar.instrucao}</Texto>
      <FormField
        control={control}
        nome="email"
        rotulo={t.confirmar.email}
        testID="confirmar-email"
        keyboardType="email-address"
      />
      <FormField
        control={control}
        nome="codigo"
        rotulo={t.confirmar.codigo}
        testID="confirmar-codigo"
        keyboardType="number-pad"
        maxLength={6}
      />
      {erro !== null && <Notice tipo="erro" testID="confirmar-erro" texto={errorMessage(erro)} />}
      <Button
        rotulo={ocupado ? t.confirmar.confirmando : t.confirmar.confirmar}
        testID="confirmar-enviar"
        ocupado={ocupado}
        onPress={() => void handleSubmit(executar)()}
      />
      {reenviar.erro !== null && <Notice tipo="erro" texto={errorMessage(reenviar.erro)} />}
      {reenviado === "1" && reenviar.erro === null && <Notice tipo="sucesso" texto={t.confirmar.reenviado} />}
      <Button
        tipo="link"
        rotulo={t.confirmar.reenviar}
        testID="confirmar-reenviar"
        ocupado={reenviar.ocupado}
        onPress={() => void trigger("email").then((valido) => (valido ? reenviar.executar() : undefined))}
      />
      <Button tipo="link" rotulo={t.confirmar.verCaixa} onPress={() => router.push("/inbox")} />
    </Screen>
  );
}
