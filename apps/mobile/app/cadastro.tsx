import { zodResolver } from "@hookform/resolvers/zod";
import { type AccountStatusResponse, registerRequestSchema } from "@gamebug/shared";
import { router } from "expo-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { errorMessage, fieldErrors } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { BackButton } from "@/ui/BackButton";
import { Button } from "@/ui/Button";
import { FormField } from "@/ui/FormField";
import { Notice } from "@/ui/Notice";
import { Screen } from "@/ui/Screen";
import { Texto } from "@/ui/Texto";

const formSchema = registerRequestSchema
  .extend({ confirmacao: z.string() })
  .refine((v) => v.senha === v.confirmacao, { path: ["confirmacao"], message: t.cadastro.senhasDiferentes });
type Form = z.infer<typeof formSchema>;

export default function Cadastro() {
  const { api } = useAuth();
  const { control, handleSubmit } = useForm<Form>({
    resolver: zodResolver(formSchema),
    defaultValues: { nome: "", email: "", senha: "", confirmacao: "" },
  });
  const criar = useAction(async ({ nome, email, senha }: Form) => {
    const conta = await api.post<AccountStatusResponse>("/auth/register", { nome, email, senha });
    router.replace({ pathname: "/confirmar", params: { email: conta.email } });
  });
  const campos = fieldErrors(criar.erro);

  return (
    <Screen titulo={t.cadastro.titulo}>
      <BackButton />
      <FormField
        control={control}
        nome="nome"
        rotulo={t.cadastro.nome}
        erroServidor={campos["nome"]}
        autoCapitalize="words"
      />
      <FormField
        control={control}
        nome="email"
        rotulo={t.cadastro.email}
        erroServidor={campos["email"]}
        keyboardType="email-address"
      />
      <FormField
        control={control}
        nome="senha"
        rotulo={t.cadastro.senha}
        erroServidor={campos["senha"]}
        secureTextEntry
      />
      <Texto fraco>{t.cadastro.regraSenha}</Texto>
      <FormField control={control} nome="confirmacao" rotulo={t.cadastro.confirmacao} secureTextEntry />
      {criar.erro !== null && <Notice tipo="erro" texto={errorMessage(criar.erro)} />}
      <Button
        rotulo={criar.ocupado ? t.cadastro.criando : t.cadastro.criar}
        ocupado={criar.ocupado}
        onPress={() => void handleSubmit(criar.executar)()}
      />
    </Screen>
  );
}
