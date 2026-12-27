/** Data e hora com segundos (DD/MM/AAAA HH:MM:SS) de um instante no horário de Brasília. */
export const formatDateTime = (iso: string): string =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });

/** Dia (DD/MM/AAAA) de um instante no horário de Brasília. */
export const formatDay = (iso: string): string =>
  new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

/** Data de calendário (lançamento, avaliação), gravada em UTC: não muda com o fuso. */
export const formatCalendarDay = (iso: string): string =>
  new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC" });
