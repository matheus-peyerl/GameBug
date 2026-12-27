// ⚠️ Os desvios deste módulo são PROPOSITAIS (gabarito do treino de QA): não corrija, não remova, não "limpe".
import type { BugDefinition } from "../catalog";

/**
 * Bugs do `tutorial_user`, um por missão de docs/qa/tutorial.md. A resposta deles é pública no site, por isso o
 * escopo "tutorial" os deixa fora do sorteio do chaos_user e dos pacotes próprios.
 */
export const TUTORIAL_BUGS: readonly BugDefinition[] = [
  {
    code: "TUT_CLASSIFICACAO_LIVRE",
    area: "catalogo",
    type: "funcional",
    severity: "alta",
    description: "O detalhe de todo jogo vem com a classificação indicativa Livre.",
    symptom: "Tutorial, jogo: classificação indicativa errada",
    frontend: false,
    scope: "tutorial",
  },
  {
    code: "TUT_TOTAL_SEM_DESCONTO",
    area: "checkout",
    type: "calculo",
    severity: "critica",
    description:
      "Com um cupom percentual, o desconto aparece certo, mas não é subtraído: o total fica igual ao subtotal, e é ele que o checkout cobra.",
    symptom: "Tutorial, carrinho: total não desconta o cupom",
    frontend: false,
    scope: "tutorial",
  },
  {
    code: "TUT_MINIMO_IGNORADO",
    area: "checkout",
    type: "validacao",
    severity: "alta",
    description: "O cupom MENOS20 é aceito com a base abaixo do mínimo de R$ 100,00.",
    symptom: "Tutorial, carrinho: cupom aceito abaixo do valor mínimo",
    frontend: false,
    scope: "tutorial",
  },
];
