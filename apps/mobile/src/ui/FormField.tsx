import type { ComponentProps } from "react";
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";
import { Field } from "./Field";

type Props<T extends FieldValues> = Omit<
  ComponentProps<typeof Field>,
  "value" | "onChangeText" | "erro" | "ref"
> & {
  // `any`: a saída do formulário (o que o schema transforma) não importa a um campo.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly control: Control<T, unknown, any>;
  readonly nome: FieldPath<T>;
  /** Formata o texto digitado ou colado. */
  readonly mascara?: (v: string) => string;
  /** Erro do servidor para este campo (422); o do formulário vem primeiro. */
  readonly erroServidor?: string | undefined;
};

/** `Field` ligado ao React Hook Form. */
export function FormField<T extends FieldValues>({
  control,
  nome,
  mascara,
  erroServidor,
  ...campo
}: Props<T>) {
  return (
    <Controller
      control={control}
      name={nome}
      render={({ field, fieldState }) => (
        <Field
          {...campo}
          value={field.value}
          ref={field.ref}
          onChangeText={(v) => field.onChange(mascara ? mascara(v) : v)}
          onBlur={field.onBlur}
          erro={fieldState.error?.message ?? erroServidor}
        />
      )}
    />
  );
}
