import { zodResolver } from "@hookform/resolvers/zod";
import { emailSchema, passwordSchema } from "@gamebug/shared";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { errorMessage, fieldErrors } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { restartAt } from "@/lib/navigation";
import { useAction } from "@/lib/useAction";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { FormField } from "@/ui/FormField";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";

interface Form {
  email: string;
  codigo: string;
  nova_senha: string;
}

export default function RedefinirSenha() {
  const { api } = useAuth();
  const { email = "", token } = useLocalSearchParams<{ email?: string; token?: string }>();
  const [pronto, setPronto] = useState(false);
  // Pelo link, o token substitui o e-mail e o código.
  const schema = useMemo(
    () =>
      z.object({
        email: token ? z.string() : emailSchema,
        codigo: token ? z.string() : z.string().regex(/^\d{6}$/, "O código tem 6 dígitos."),
        nova_senha: passwordSchema,
      }),
    [token],
  );
  const { control, handleSubmit } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { email, codigo: "", nova_senha: "" },
  });
  const salvar = useAction(async (d: Form) => {
    await api.post("/auth/password/reset", token ? { token, nova_senha: d.nova_senha } : d);
    setPronto(true);
  });

  if (pronto) {
    return (
      <Screen titulo={t.redefinir.titulo}>
        <Notice tipo="sucesso" texto={t.redefinir.sucesso} />
        <Button rotulo={t.redefinir.irLogin} testID="redefinir-ir-login" onPress={() => restartAt("/")} />
      </Screen>
    );
  }
  return (
    <Screen titulo={t.redefinir.titulo}>
      <BackButton />
      {!token && (
        <>
          <FormField
            control={control}
            nome="email"
            rotulo={t.redefinir.email}
            testID="redefinir-email"
            keyboardType="email-address"
          />
          <FormField
            control={control}
            nome="codigo"
            rotulo={t.redefinir.codigo}
            testID="redefinir-codigo"
            keyboardType="number-pad"
            maxLength={6}
          />
        </>
      )}
      <FormField
        control={control}
        nome="nova_senha"
        rotulo={t.redefinir.novaSenha}
        testID="redefinir-senha"
        erroServidor={fieldErrors(salvar.erro)["nova_senha"]}
        secureTextEntry
      />
      {salvar.erro !== null && (
        <Notice tipo="erro" testID="redefinir-erro" texto={errorMessage(salvar.erro)} />
      )}
      <Button
        rotulo={salvar.ocupado ? t.redefinir.salvando : t.redefinir.salvar}
        testID="redefinir-enviar"
        ocupado={salvar.ocupado}
        onPress={() => void handleSubmit(salvar.executar)()}
      />
    </Screen>
  );
}
