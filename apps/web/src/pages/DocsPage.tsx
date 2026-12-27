import { Fragment } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Navigate, NavLink, useParams } from "react-router-dom";
import { CARTA, DOC_PAGES, type DocPage, trechos, TUTORIAL } from "@/docs/content";
import { t } from "@/i18n/pt-BR";
import { cn } from "@/lib/utils";
import { NotFoundPage } from "./NotFoundPage";

/** Ordem do índice: o tutorial e a carta no topo, depois as páginas do produto. */
const INDICE: readonly DocPage[] = [TUTORIAL, CARTA, ...DOC_PAGES];

/** Numa tela estreita, a tabela larga rola dentro da própria caixa, sem empurrar a página. */
const COMPONENTES: Components = {
  table: ({ children }) => (
    <div className="mb-6 overflow-x-auto">
      <table>{children}</table>
    </div>
  ),
};

export function DocsPage() {
  const { slug } = useParams();
  const page = slug ? INDICE.find((p) => p.slug === slug) : DOC_PAGES[0];

  if (!page) return <NotFoundPage />;
  // A introdução mora em /docs (é para lá que o índice aponta): o endereço com o slug dela não duplica a página.
  if (slug && slug === DOC_PAGES[0]?.slug) return <Navigate to="/docs" replace />;

  return (
    <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
      <aside>
        <nav aria-label={t.docs.indice}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            {t.docs.titulo}
          </p>
          <ul className="flex flex-col gap-1">
            {INDICE.map((p) => (
              <li key={p.slug}>
                <NavLink
                  to={p === DOC_PAGES[0] ? "/docs" : `/docs/${p.slug}`}
                  end
                  className={cn(
                    "block rounded-md px-3 py-2 text-sm hover:bg-slate-800",
                    p.slug === page.slug ? "bg-slate-800 text-white" : "text-slate-300",
                  )}
                  aria-current={p.slug === page.slug ? "page" : undefined}
                >
                  {p.title}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <article className="docs-content min-w-0">
        {trechos(page.markdown).map(({ resumo, markdown }, i) => {
          const texto = (
            <Markdown remarkPlugins={[remarkGfm]} components={COMPONENTES}>
              {markdown}
            </Markdown>
          );
          // A página entra na chave: uma dica aberta não passa aberta para outra página.
          const chave = `${page.slug}-${i}`;
          if (resumo === null) return <Fragment key={chave}>{texto}</Fragment>;
          return (
            <details key={chave}>
              <summary>{resumo}</summary>
              {texto}
            </details>
          );
        })}
      </article>
    </div>
  );
}
