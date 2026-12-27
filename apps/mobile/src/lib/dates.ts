/** Data e hora com segundos (DD/MM/AAAA HH:MM:SS) de um instante no horário de Brasília. */
export const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
