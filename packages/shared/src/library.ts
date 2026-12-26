/** Ordens da biblioteca, no site e no app. */
export const LIBRARY_ORDERS = ["nome", "nome_desc", "recentes"] as const;
export type LibraryOrder = (typeof LIBRARY_ORDERS)[number];

/** Minúsculas e sem acentos, para a busca não diferenciar maiúsculas nem acentuação. */
export function normalizeSearch(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Busca por nome e ordenação de uma aba. Sem `recencia` (a aba não tem data), "recentes" ordena por nome. */
export function filterLibrary<T extends { nome: string }>(
  itens: readonly T[],
  busca: string,
  ordem: LibraryOrder,
  recencia: ((item: T) => string) | null,
): T[] {
  const termo = normalizeSearch(busca.trim());
  const achados = termo ? itens.filter((i) => normalizeSearch(i.nome).includes(termo)) : [...itens];
  const porNome = (a: T, b: T) => a.nome.localeCompare(b.nome, "pt-BR");
  if (ordem === "nome_desc") return achados.sort((a, b) => porNome(b, a));
  if (ordem === "recentes" && recencia) {
    return achados.sort((a, b) => recencia(b).localeCompare(recencia(a)) || porNome(a, b));
  }
  return achados.sort(porNome);
}
