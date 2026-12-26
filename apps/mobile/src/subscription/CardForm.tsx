import { zodResolver } from "@hookform/resolvers/zod";
import {
  maskCard,
  maskCvv,
  maskExpiry,
  type SubscriptionCard,
  subscriptionCardSchema,
} from "@gamebug/shared";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { errorMessage, fieldErrors } from "@/api/errors";
import { t } from "@/i18n/pt-BR";
import { useAction } from "@/lib/useAction";
import { Button } from "@/ui/Button";
import { FormField } from "@/ui/FormField";
import { Notice } from "@/ui/Notice";
import { Texto } from "@/ui/Texto";

const CAMPOS = ["numero", "nome", "validade", "cvv"] as const;
const VAZIO: SubscriptionCard = { numero: "", nome: "", validade: "", cvv: "" };

interface Props {
  readonly resumo: string;
  readonly botao: string;
  /** Rejeita com o erro da API: o do campo aparece nele, o resto vira aviso. */
  readonly aoEnviar: (cartao: SubscriptionCard) => Promise<void>;
  readonly aoFechar: () => void;
}

/** Cartão da assinatura: as regras e máscaras do checkout, sem parcelas. Nada do que é digitado é guardado. */
export function CardForm({ resumo, botao, aoEnviar, aoFechar }: Props) {
  const [aviso, setAviso] = useState<string | null>(null);
  const { control, handleSubmit, setError, setFocus } = useForm<SubscriptionCard>({
    resolver: zodResolver(subscriptionCardSchema),
    defaultValues: VAZIO,
  });
  const envio = useAction(async (cartao: SubscriptionCard) => {
    setAviso(null);
    try {
      await aoEnviar(cartao);
    } catch (e) {
      const erros = fieldErrors(e);
      const conhecidos = CAMPOS.filter((c) => erros[`cartao.${c}`] !== undefined);
      for (const c of conhecidos) setError(c, { type: "servidor", message: erros[`cartao.${c}`] ?? "" });
      if (conhecidos[0] !== undefined) setFocus(conhecidos[0]);
      else setAviso(errorMessage(e));
    }
  });
  const enviar = handleSubmit((cartao) => envio.executar(cartao));

  return (
    <>
      <Texto testID="assinatura-resumo">{resumo}</Texto>
      <FormField
        control={control}
        nome="numero"
        rotulo={t.assinatura.numero}
        testID="assinatura-numero"
        keyboardType="number-pad"
        autoComplete="off"
        placeholder="0000 0000 0000 0000"
        mascara={maskCard}
      />
      <FormField
        control={control}
        nome="nome"
        rotulo={t.assinatura.nomeCartao}
        testID="assinatura-nome"
        autoComplete="off"
        autoCapitalize="characters"
      />
      <FormField
        control={control}
        nome="validade"
        rotulo={t.assinatura.validade}
        testID="assinatura-validade"
        keyboardType="number-pad"
        autoComplete="off"
        placeholder="MM/AA"
        mascara={maskExpiry}
      />
      <FormField
        control={control}
        nome="cvv"
        rotulo={t.assinatura.cvv}
        testID="assinatura-cvv"
        keyboardType="number-pad"
        autoComplete="off"
        mascara={maskCvv}
      />
      {aviso !== null && <Notice tipo="erro" testID="assinatura-alerta" texto={aviso} />}
      <Button
        rotulo={envio.ocupado ? t.assinatura.assinando : botao}
        testID="assinatura-confirmar"
        ocupado={envio.ocupado}
        onPress={() => void enviar()}
      />
      <Button tipo="link" rotulo={t.assinatura.fechar} desativado={envio.ocupado} onPress={aoFechar} />
    </>
  );
}
