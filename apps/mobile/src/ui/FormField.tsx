import type { ComponentProps } from "react";
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";
import { Field } from "./Field";

type Props<T extends FieldValues> = Omit<ComponentProps<typeof Field>, "value" | "onChangeText" | "erro"> & {
  readonly control: Control<T>;
  readonly nome: FieldPath<T>;
  /** Erro do servidor para este campo (422); o do formulário vem primeiro. */
  readonly erroServidor?: string | undefined;
};

/** `Field` ligado ao React Hook Form. */
export function FormField<T extends FieldValues>({ control, nome, erroServidor, ...campo }: Props<T>) {
  return (
    <Controller
      control={control}
      name={nome}
      render={({ field, fieldState }) => (
        <Field
          {...campo}
          value={field.value}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          erro={fieldState.error?.message ?? erroServidor}
        />
      )}
    />
  );
}
