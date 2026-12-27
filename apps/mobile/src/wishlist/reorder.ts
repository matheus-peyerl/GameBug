/** Posição e altura de uma linha dentro da lista, medidas pelo aparelho. */
export interface Medida {
  readonly y: number;
  readonly height: number;
}

const centro = (m: Medida) => m.y + m.height / 2;

/** Em que posição cai a linha `de`, arrastada `dy` pontos: quantas das outras ficam acima do centro dela. */
export function dropIndex(linhas: readonly Medida[], de: number, dy: number): number {
  const arrastada = linhas[de];
  if (!arrastada) return de;
  const c = centro(arrastada) + dy;
  return linhas.filter((m, i) => i !== de && centro(m) < c).length;
}

export function mover<T>(lista: readonly T[], de: number, para: number): T[] {
  const nova = [...lista];
  nova.splice(para, 0, ...nova.splice(de, 1));
  return nova;
}
