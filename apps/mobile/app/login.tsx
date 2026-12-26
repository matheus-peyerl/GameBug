import { zodResolver } from "@hookform/resolvers/zod";
import { SENHA_COMUM, USUARIOS_TESTE } from "@gamebug/shared";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { z } from "zod";
import { errorMessage, fieldErrors } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Button } from "@/ui/Button";
import { FormField } from "@/ui/FormField";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";
import { cores, espaco } from "@/ui/theme";

const formSchema = z.object({
  // Sem aparar: o nome de usuário é comparado exatamente, na tela e na API.
  usuario: z.string().refine((v) => v.trim().length > 0, t.login.informeUsuario),
  senha: z.string().min(1, t.login.informeSenha),
  seed: z.string().trim(),
});
type Form = z.infer<typeof formSchema>;

export default function Login() {
  const { status, login, motivo } = useAuth();
  const { confirmado } = useLocalSearchParams<{ confirmado?: string }>();
  const [opcoes, setOpcoes] = useState(false);
  const { control, handleSubmit } = useForm<Form>({
    resolver: zodResolver(formSchema),
    defaultValues: { usuario: "", senha: "", seed: "" },
  });
  const entrar = useAction((d: Form) => login(d.usuario, d.senha, d.seed || undefined));
  const campos = Object.values(fieldErrors(entrar.erro));

  // Entra com a pilha vazia: uma sessão que acabou longe das abas deixa as telas dela embaixo do login.
  useFocusEffect(
    useCallback(() => {
      if (status !== "logado") return;
      if (router.canDismiss()) router.dismissAll();
      router.replace("/inicio");
    }, [status]),
  );

  if (status === "logado") return null;
  return (
    <Screen titulo={t.login.titulo}>
      {motivo === "expirou" && <Notice tipo="info" texto={t.auth.sessaoExpirada} />}
      {confirmado === "1" && <Notice tipo="sucesso" texto={t.auth.contaConfirmada} />}
      <FormField
        control={control}
        nome="usuario"
        rotulo={t.login.usuario}
        testID="login-usuario"
        autoComplete="username"
      />
      <FormField
        control={control}
        nome="senha"
        rotulo={t.login.senha}
        testID="login-senha"
        autoComplete="current-password"
        secureTextEntry
      />
      <Button
        tipo="link"
        rotulo={t.login.opcoesTeste}
        testID="login-opcoes"
        onPress={() => setOpcoes((v) => !v)}
      />
      {opcoes && <FormField control={control} nome="seed" rotulo={t.login.seed} testID="login-seed" />}
      {entrar.erro !== null && (
        <Notice
          tipo="erro"
          testID="login-erro"
          texto={campos.length > 0 ? campos.join("\n") : errorMessage(entrar.erro)}
        />
      )}
      <Button
        rotulo={entrar.ocupado ? t.login.entrando : t.login.entrar}
        testID="login-entrar"
        ocupado={entrar.ocupado}
        onPress={() => void handleSubmit(entrar.executar)()}
      />
      <View>
        <Button
          tipo="link"
          rotulo={t.login.esqueci}
          testID="login-esqueci"
          onPress={() => router.push("/esqueci-senha")}
        />
        <Button
          tipo="link"
          rotulo={t.login.criarConta}
          testID="login-criar-conta"
          onPress={() => router.push("/cadastro")}
        />
        <Button
          tipo="link"
          rotulo={t.inbox.titulo}
          testID="login-inbox"
          onPress={() => router.push("/inbox")}
        />
        <Button
          tipo="link"
          rotulo={t.servidor.titulo}
          testID="login-servidor"
          onPress={() => router.push("/servidor")}
        />
      </View>
      <View testID="login-usuarios-teste" style={estilos.bloco}>
        <Texto>{t.login.usuariosTeste}</Texto>
        <Texto fraco>{USUARIOS_TESTE.join(", ")}</Texto>
        <Texto>{`${t.login.senhaComum} ${SENHA_COMUM}`}</Texto>
      </View>
      <Texto fraco>{t.aviso.treino}</Texto>
    </Screen>
  );
}

const estilos = StyleSheet.create({
  bloco: {
    gap: espaco.p,
    padding: espaco.m,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 8,
    backgroundColor: cores.painel,
  },
});
