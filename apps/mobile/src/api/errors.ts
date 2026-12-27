import { t } from "@/i18n/pt-BR";
import { ApiError, NetworkError, ServerMovedError } from "./client";

/** Erros por campo de um 422 (`errors[].campo` → mensagem). */
export function fieldErrors(e: unknown): Record<string, string> {
  if (!(e instanceof ApiError) || !e.problem.errors) return {};
  return Object.fromEntries(e.problem.errors.map((x) => [x.campo, x.mensagem]));
}

/** Mensagem para mostrar num aviso. */
export function errorMessage(e: unknown): string {
  if (e instanceof NetworkError) return t.conexao.semResposta;
  if (e instanceof ServerMovedError) return t.servidor.mudou(e.endereco);
  return (e instanceof ApiError && e.problem.detail) || t.erroGenerico;
}
