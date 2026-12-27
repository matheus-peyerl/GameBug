/**
 * Documentação oficial do produto: os markdown de `docs/produto/` na raiz do repositório, mais o tutorial
 * (`docs/qa/tutorial.md`) e a carta da Bugs S.A. com os requisitos para o QA (`docs/qa/requisitos-gamebug.md`).
 */
export interface DocPage {
  slug: string;
  title: string;
  markdown: string;
}

const files = import.meta.glob<string>("../../../../docs/produto/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

function titleOf(markdown: string, fallback: string): string {
  const match = /^#\s+(.+)$/m.exec(markdown);
  return match?.[1]?.trim() ?? fallback;
}

/** Páginas na ordem dos nomes de arquivo (00-, 01-, ...). */
export const DOC_PAGES: readonly DocPage[] = Object.keys(files)
  .sort()
  .map((path) => {
    const slug = path.split("/").pop()!.replace(/\.md$/, "");
    const markdown = files[path]!;
    return { slug, title: titleOf(markdown, slug), markdown };
  });

const carta = import.meta.glob<string>("../../../../docs/qa/requisitos-gamebug.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** No arquivo, as páginas da documentação aparecem como código (`/docs/...`); no site, viram links. */
function linkarDocs(markdown: string): string {
  return markdown.replace(/`(\/docs\/[a-z0-9-]+)`/g, "[$1]($1)");
}

const tutorial = import.meta.glob<string>("../../../../docs/qa/tutorial.md", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Primeira página do índice, para quem nunca usou o GameBug; /docs continua sendo a introdução. */
export const TUTORIAL: DocPage = {
  slug: "tutorial",
  title: "Comece aqui: sua primeira caça",
  markdown: Object.values(tutorial)[0] ?? "",
};

/** A carta vem depois do tutorial. O endereço é o antigo, para não quebrar os links que já existem. */
export const CARTA: DocPage = {
  slug: "comece-aqui",
  title: "Carta da Bugs S.A.",
  markdown: linkarDocs(Object.values(carta)[0] ?? ""),
};

export interface Trecho {
  /** Com resumo, o trecho começa fechado; sem, é texto normal. */
  readonly resumo: string | null;
  readonly markdown: string;
}

/** Separa os `<details>` (dicas e respostas), que o Markdown do site não desenha: HTML não é aceito nele. */
export function trechos(markdown: string): Trecho[] {
  const partes = markdown.split(/^<details>\n<summary>(.+)<\/summary>\n([\s\S]*?)^<\/details>$/m);
  const lista: Trecho[] = [];
  // Um grupo a cada três partes: texto, resumo e conteúdo.
  for (let i = 0; i < partes.length; i += 3) {
    lista.push({ resumo: null, markdown: partes[i]! });
    if (i + 1 < partes.length) lista.push({ resumo: partes[i + 1]!, markdown: partes[i + 2]! });
  }
  return lista.filter((x) => x.markdown.trim() !== "");
}
