import { zodResolver } from "@hookform/resolvers/zod";
import type { Review } from "@gamebug/shared";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { StyleSheet, Text } from "react-native";
import { z } from "zod";
import { errorMessage } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Button } from "@/ui/Button";
import { FormField } from "@/ui/FormField";
import { Notice } from "@/ui/Notice";
import { RadioGroup } from "@/ui/RadioGroup";
import { cores } from "@/ui/theme";
import { gamePath } from "./api";

const MAXIMO = 500;
const NOTAS = [1, 2, 3, 4, 5].map((valor) => ({ valor, rotulo: t.avaliacoes.estrelas(valor) }));

const formSchema = z.object({
  /** 0 é "sem escolha". */
  nota: z.number().min(1, t.avaliacoes.erroNota),
  comentario: z
    .string()
    .trim()
    .min(1, t.avaliacoes.erroComentarioVazio)
    .max(MAXIMO, t.avaliacoes.erroComentarioLongo),
});
type Form = z.infer<typeof formSchema>;

export function ReviewForm({ slug, aoEnviar }: { slug: string; aoEnviar: () => void }) {
  const { api } = useAuth();
  const [enviada, setEnviada] = useState(false);
  const { control, handleSubmit, reset } = useForm<Form>({
    resolver: zodResolver(formSchema),
    defaultValues: { nota: 0, comentario: "" },
  });
  // Conta como o servidor: sem os espaços das pontas.
  const tamanho = useWatch({ control, name: "comentario" }).trim().length;
  const envio = useAction(async (dados: Form) => {
    setEnviada(false);
    await api.post<Review>(`${gamePath(slug)}/reviews`, dados);
    reset();
    setEnviada(true);
    aoEnviar();
  });

  return (
    <>
      <Text accessibilityRole="header" style={estilos.titulo}>
        {t.avaliacoes.formulario}
      </Text>
      <Controller
        control={control}
        name="nota"
        render={({ field, fieldState }) => (
          <RadioGroup
            rotulo={t.avaliacoes.suaNota}
            valor={field.value}
            opcoes={NOTAS}
            onChange={field.onChange}
            erro={fieldState.error?.message}
          />
        )}
      />
      <FormField
        control={control}
        nome="comentario"
        rotulo={t.avaliacoes.comentario}
        autoCapitalize="sentences"
        multiline
      />
      <Text style={[estilos.contador, tamanho > MAXIMO && estilos.demais]}>
        {t.avaliacoes.contador(tamanho)}
      </Text>
      {envio.erro !== null && <Notice tipo="erro" texto={errorMessage(envio.erro)} />}
      {enviada && <Notice tipo="sucesso" texto={t.avaliacoes.enviada} />}
      <Button
        rotulo={envio.ocupado ? t.avaliacoes.enviando : t.avaliacoes.enviar}
        ocupado={envio.ocupado}
        onPress={() => void handleSubmit(envio.executar)()}
      />
    </>
  );
}

const estilos = StyleSheet.create({
  titulo: { color: cores.titulo, fontSize: 16, fontWeight: "600" },
  contador: { color: cores.textoFraco, fontSize: 12, textAlign: "right" },
  demais: { color: cores.erro },
});
