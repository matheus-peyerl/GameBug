/**
 * Executa `tarefa` com prazo: estourou, aborta e rejeita. O React Native não põe limite nenhum nas
 * chamadas de rede, e nem toda implementação de `fetch` rejeita ao ser abortada; por isso a corrida.
 */
export async function withDeadline<T>(ms: number, tarefa: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controle = new AbortController();
  let prazo: ReturnType<typeof setTimeout> | undefined;
  const estourou = new Promise<never>((_, reject) => {
    prazo = setTimeout(() => {
      reject(new Error("Prazo esgotado."));
      controle.abort();
    }, ms);
  });
  try {
    return await Promise.race([tarefa(controle.signal), estourou]);
  } finally {
    clearTimeout(prazo);
  }
}
