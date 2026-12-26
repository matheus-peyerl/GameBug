import { zodResolver } from "@hookform/resolvers/zod";
import {
  type Cart,
  checkoutRequestSchema,
  installmentOptions,
  isExpiryValid,
  maskCpf,
  type Order,
  parseExpiry,
} from "@gamebug/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { type FieldErrors, type Resolver, useForm } from "react-hook-form";
import { errorMessage, fieldErrors } from "@/api/errors";
import { t } from "@/i18n/pt-BR";
import { Button } from "@/ui/Button";
import { FormField } from "@/ui/FormField";
import { Notice } from "@/ui/Notice";
import { type CamposCheckout, PaymentFields } from "./PaymentFields";
import { type DadosCheckout, useCheckout } from "./useCheckout";

type ResolverCheckout = Resolver<CamposCheckout, unknown, DadosCheckout>;
// O schema valida o corpo da API; o formulário tem os mesmos campos, com os do cartão sempre presentes.
const validarCorpo = zodResolver(
  checkoutRequestSchema.omit({ total_esperado: true }),
) as unknown as ResolverCheckout;

/** Campos na ordem da tela: o primeiro com erro recebe o foco. */
const CAMPOS = [
  "comprador.nome",
  "comprador.cpf",
  "comprador.email",
  "pagamento.numero",
  "pagamento.nome",
  "pagamento.validade",
  "pagamento.cvv",
] as const;

const VAZIO: CamposCheckout = {
  comprador: { nome: "", cpf: "", email: "" },
  pagamento: { tipo: "cartao", numero: "", nome: "", validade: "", cvv: "", parcelas: 1 },
};

const vencida = (validade: string, agora: string) => {
  const v = parseExpiry(validade);
  return v !== null && !isExpiryValid(v, new Date(agora));
};

interface Props {
  readonly cart: Cart;
  /** Variação `envio`. */
  readonly livre: boolean;
  readonly aoCriar: () => void;
  readonly aoConcluir: (pedido: Order) => void;
  /** Falha com a tela já fechada: devolve true se cuidou do aviso. */
  readonly aoFalharFora: (e: unknown) => boolean;
}

export function CheckoutForm({ cart, livre, aoCriar, aoConcluir, aoFalharFora }: Props) {
  const [aviso, setAviso] = useState<string | null>(null);
  // O resolver é criado uma vez e lê o relógio atual por aqui.
  const agora = useRef(cart.agora);
  useEffect(() => {
    agora.current = cart.agora;
  }, [cart.agora]);

  const resolver = useMemo<ResolverCheckout>(
    () => async (valores, contexto, opcoes) => {
      const r = await validarCorpo(valores, contexto, opcoes);
      const erros: FieldErrors<CamposCheckout> = r.errors;
      const { tipo, validade } = valores.pagamento;
      if (tipo !== "cartao" || erros.pagamento?.validade || !vencida(validade, agora.current)) return r;
      return {
        values: {},
        errors: {
          ...erros,
          pagamento: { ...erros.pagamento, validade: { type: "validade", message: t.checkout.vencido } },
        },
      };
    },
    [],
  );
  const { control, handleSubmit, setError, setFocus, setValue, getValues } = useForm<
    CamposCheckout,
    unknown,
    DadosCheckout
  >({ resolver, defaultValues: VAZIO });

  // O total mudou e a opção escolhida não existe mais: volta para 1x.
  const maxParcelas = installmentOptions(Math.round(cart.total * 100)).length;
  useEffect(() => {
    if (getValues("pagamento.parcelas") > maxParcelas) setValue("pagamento.parcelas", 1);
  }, [maxParcelas, getValues, setValue]);

  const { pagar, enviando } = useCheckout({
    cart,
    livre,
    aoCriar,
    aoConcluir,
    aoFalhar: (e) => {
      if (aoFalharFora(e)) return;
      const porCampo = fieldErrors(e);
      const conhecidos = CAMPOS.filter((c) => porCampo[c] !== undefined);
      for (const c of conhecidos) setError(c, { type: "servidor", message: porCampo[c] ?? "" });
      if (conhecidos[0] !== undefined) setFocus(conhecidos[0]);
      else setAviso(errorMessage(e));
    },
  });
  const enviar = handleSubmit((dados) => {
    setAviso(null);
    return pagar(dados);
  });

  return (
    <>
      <FormField
        control={control}
        nome="comprador.nome"
        rotulo={t.checkout.nome}
        testID="checkout-nome"
        autoCapitalize="words"
        autoComplete="off"
      />
      <FormField
        control={control}
        nome="comprador.cpf"
        rotulo={t.checkout.cpf}
        testID="checkout-cpf"
        keyboardType="number-pad"
        autoComplete="off"
        placeholder="000.000.000-00"
        mascara={maskCpf}
      />
      <FormField
        control={control}
        nome="comprador.email"
        rotulo={t.checkout.email}
        testID="checkout-email"
        keyboardType="email-address"
        autoComplete="off"
      />
      <PaymentFields control={control} total={cart.total} />
      {aviso !== null && <Notice tipo="erro" testID="checkout-erro" texto={aviso} />}
      <Button
        rotulo={enviando ? t.checkout.processando : t.checkout.pagar}
        testID="checkout-pagar"
        ocupado={enviando && !livre}
        onPress={() => void enviar()}
      />
    </>
  );
}
