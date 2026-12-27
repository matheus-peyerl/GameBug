import type { UnavailableMotivo } from "@gamebug/shared";

/** Um 503 que vale para o GameBug inteiro. O do pagamento fica no lugar da ação. */
export interface Indisponivel {
  readonly motivo: Extract<UnavailableMotivo, "fora_do_ar" | "manutencao">;
  readonly detail: string;
  /** Segundos do `Retry-After` (0 se ausente). */
  readonly retryAfter: number;
}

const ouvintes = new Set<(x: Indisponivel) => void>();

export function ouvirIndisponivel(f: (x: Indisponivel) => void): () => void {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
}

/** Olha a resposta de qualquer chamada: quem decide é o `motivo`, nunca o texto. */
export function conferirIndisponivel(status: number, corpo: unknown, retryAfter: string | null): void {
  if (status !== 503 || typeof corpo !== "object" || corpo === null) return;
  const { motivo, detail } = corpo as { motivo?: UnavailableMotivo; detail?: string };
  if (motivo !== "fora_do_ar" && motivo !== "manutencao") return;
  const segundos = Number(retryAfter);
  const aviso = { motivo, detail: detail ?? "", retryAfter: segundos > 0 ? segundos : 0 };
  ouvintes.forEach((f) => f(aviso));
}
