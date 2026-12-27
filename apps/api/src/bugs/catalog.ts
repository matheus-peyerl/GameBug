// ⚠️ Os desvios deste módulo são PROPOSITAIS (gabarito do treino de QA): não corrija, não remova, não "limpe".
import type { SessionPlatform } from "@gamebug/shared";
import { DEFINITIONS } from "./definitions";

export type BugType =
  | "funcional"
  | "calculo"
  | "visual"
  | "desempenho"
  | "intermitente"
  | "api"
  | "validacao"
  | "acessibilidade"
  | "resiliencia"
  | "data";

export type Severity = "baixa" | "media" | "alta" | "critica";

/**
 * sessao: ativado pela sessão (login); entra no sorteio do chaos_user.
 * conta: ativado pelo perfil da conta do cadastro, em fluxos sem login; fora do sorteio.
 * tutorial: só do tutorial_user; fora do sorteio e dos pacotes próprios, porque a resposta é pública.
 */
export type BugScope = "sessao" | "conta" | "tutorial";

/** Onde o bug aparece: no site, no app Android ou nos dois. */
export type BugPlatform = "web" | "mobile" | "ambos";

export interface BugDefinition {
  readonly code: string;
  readonly area: string;
  readonly type: BugType;
  readonly severity: Severity;
  readonly description: string;
  /** Frase pública e única, ex.: "Carrinho: valor total incorreto". */
  readonly symptom: string;
  /** true quando a variação acontece no navegador (recebe token opaco). */
  readonly frontend: boolean;
  readonly scope: BugScope;
  /** Só para os bugs de interface (padrão: `web`). Os de servidor valem sempre nos dois. */
  readonly platform?: BugPlatform;
  /**
   * Obrigatório quando `frontend`: 16 hexadecimais aleatórios e fixos, sem relação com o código.
   * É a única coisa que o bundle do site conhece do bug.
   */
  readonly presentationId?: string;
}

export function platformOf(bug: Pick<BugDefinition, "frontend" | "platform">): BugPlatform {
  return bug.frontend ? (bug.platform ?? "web") : "ambos";
}

const PRESENTATION_ID_PATTERN = /^[0-9a-f]{16}$/;

/** MAIÚSCULAS_COM_UNDERSCORE: começa com letra, sem underscore no início, no fim ou repetido. */
const CODE_PATTERN = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/;

export class BugCatalog {
  private readonly byCode = new Map<string, BugDefinition>();
  private readonly symptoms = new Set<string>();
  private readonly presentationIds = new Set<string>();

  register(bug: BugDefinition): void {
    if (!CODE_PATTERN.test(bug.code)) {
      throw new Error(`Código de bug fora do padrão MAIÚSCULAS_COM_UNDERSCORE: "${bug.code}"`);
    }
    if (this.byCode.has(bug.code)) {
      throw new Error(`Código de bug duplicado: ${bug.code}`);
    }
    if (this.symptoms.has(bug.symptom)) {
      throw new Error(`Sintoma duplicado (${bug.code}): "${bug.symptom}"`);
    }
    if (!bug.frontend && bug.platform !== undefined && bug.platform !== "ambos") {
      throw new Error(`Bug de servidor vale nas duas plataformas; tire o platform: ${bug.code}`);
    }
    if (bug.frontend) {
      if (!bug.presentationId || !PRESENTATION_ID_PATTERN.test(bug.presentationId)) {
        throw new Error(`Bug de frontend sem presentationId de 16 hexadecimais: ${bug.code}`);
      }
      if (this.presentationIds.has(bug.presentationId)) {
        throw new Error(`presentationId duplicado (${bug.code}): ${bug.presentationId}`);
      }
      this.presentationIds.add(bug.presentationId);
    }
    this.byCode.set(bug.code, bug);
    this.symptoms.add(bug.symptom);
  }

  get(code: string): BugDefinition | undefined {
    return this.byCode.get(code);
  }

  all(): BugDefinition[] {
    return this.codes().map((c) => this.byCode.get(c)!);
  }

  codes(): string[] {
    return [...this.byCode.keys()].sort();
  }

  /**
   * Códigos que o sorteio do chaos_user pode escolher: só os de escopo sessão, ordenados. No site ficam de
   * fora os bugs só do app, para as seeds dele não mudarem; no app (e sem plataforma) vale o catálogo inteiro.
   */
  drawableCodes(platform?: SessionPlatform): string[] {
    return this.codes().filter((c) => {
      const bug = this.byCode.get(c)!;
      return bug.scope === "sessao" && !(platform === "web" && platformOf(bug) === "mobile");
    });
  }
}

/** Catálogo global, preenchido pelas definições de `definitions/`. */
export const CATALOG = new BugCatalog();
for (const bug of DEFINITIONS) CATALOG.register(bug);
