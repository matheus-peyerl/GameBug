/** Valor em reais: `R$ 1.234,50`. */
export const formatBRL = (valor: number): string =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Nota com uma casa decimal: `4,5`. */
export const formatNota = (nota: number): string =>
  nota.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
