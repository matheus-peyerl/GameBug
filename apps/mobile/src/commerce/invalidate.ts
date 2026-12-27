import type { QueryClient } from "@tanstack/react-query";

export const BIBLIOTECA = ["biblioteca"] as const;
export const ALUGUEIS = ["alugueis"] as const;
export const JOGO = ["jogo"] as const;
export const ASSINATURA = ["assinatura"] as const;
export const COBRANCAS = ["cobrancas"] as const;
export const PLANOS = ["planos"] as const;

/** Uma compra, um aluguel ou a assinatura mudou: tudo o que diz a que jogos a pessoa tem acesso é relido. */
export function invalidateAccess(client: QueryClient): Promise<unknown> {
  return Promise.all(
    [BIBLIOTECA, ALUGUEIS, JOGO, ASSINATURA, COBRANCAS, PLANOS].map((queryKey) =>
      client.invalidateQueries({ queryKey }),
    ),
  );
}
