import { formatBRL, installmentOptions, maskCard, maskCvv, maskExpiry } from "@gamebug/shared";
import { type Control, Controller, useWatch } from "react-hook-form";
import { t } from "@/i18n/pt-BR";
import { FormField } from "@/ui/FormField";
import { RadioGroup } from "@/ui/RadioGroup";
import { Select } from "@/ui/Select";
import { Texto } from "@/ui/Texto";
import type { DadosCheckout } from "./useCheckout";

/** Valores do formulário: os campos do cartão continuam guardados com o Pix escolhido. */
export interface CamposCheckout {
  comprador: { nome: string; cpf: string; email: string };
  pagamento: {
    tipo: "cartao" | "pix";
    numero: string;
    nome: string;
    validade: string;
    cvv: string;
    parcelas: number;
  };
}

interface Props {
  readonly control: Control<CamposCheckout, unknown, DadosCheckout>;
  readonly total: number;
}

export function PaymentFields({ control, total }: Props) {
  const tipo = useWatch({ control, name: "pagamento.tipo" });
  const parcelas = installmentOptions(Math.round(total * 100)).map((o) => ({
    valor: o.n,
    rotulo: t.checkout.parcela(
      o.n,
      formatBRL(o.parcelaCentavos / 100),
      o.primeiraCentavos === o.parcelaCentavos ? null : formatBRL(o.primeiraCentavos / 100),
    ),
  }));
  return (
    <>
      <Controller
        control={control}
        name="pagamento.tipo"
        render={({ field }) => (
          <RadioGroup
            rotulo={t.checkout.formaPagamento}
            valor={field.value}
            onChange={field.onChange}
            opcoes={[
              { valor: "cartao", rotulo: t.checkout.cartao, testID: "checkout-cartao" },
              { valor: "pix", rotulo: t.checkout.pix, testID: "checkout-pix" },
            ]}
          />
        )}
      />
      {tipo === "pix" ? (
        <Texto fraco>{t.checkout.pixInfo}</Texto>
      ) : (
        <>
          <FormField
            control={control}
            nome="pagamento.numero"
            rotulo={t.checkout.numero}
            testID="checkout-numero"
            keyboardType="number-pad"
            autoComplete="off"
            placeholder="0000 0000 0000 0000"
            mascara={maskCard}
          />
          <FormField
            control={control}
            nome="pagamento.nome"
            rotulo={t.checkout.nomeCartao}
            testID="checkout-nome-cartao"
            autoComplete="off"
            autoCapitalize="characters"
          />
          <FormField
            control={control}
            nome="pagamento.validade"
            rotulo={t.checkout.validade}
            testID="checkout-validade"
            keyboardType="number-pad"
            autoComplete="off"
            placeholder="MM/AA"
            mascara={maskExpiry}
          />
          <FormField
            control={control}
            nome="pagamento.cvv"
            rotulo={t.checkout.cvv}
            testID="checkout-cvv"
            keyboardType="number-pad"
            autoComplete="off"
            mascara={maskCvv}
          />
          <Controller
            control={control}
            name="pagamento.parcelas"
            render={({ field, fieldState }) => (
              <Select
                rotulo={t.checkout.parcelas}
                testID="checkout-parcelas"
                valor={field.value}
                opcoes={parcelas}
                onChange={field.onChange}
                erro={fieldState.error?.message}
              />
            )}
          />
        </>
      )}
    </>
  );
}
