import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { GAMES } from "../../../api/src/catalog/data/games";
import { GameCover } from "./cover";

const VARIANTES = [0, 1, 2, 3] as const;

/** O SVG da capa, enxuto: sem o que só serve ao navegador e com 2 casas decimais. */
const limpo = (svg: string) =>
  svg
    .replace(/ (role|aria-label|aria-hidden|data-capa|class|font-family)="[^"]*"/g, "")
    .replace(/><\/(?:stop|rect|circle|ellipse|path|line|polygon|polyline)>/g, "/>")
    .replace(/-?\d+\.\d{3,}/g, (n) => String(Number(Number(n).toFixed(2))));

/**
 * O app Android leva a mesma arte pronta, em `apps/mobile/src/catalog/capas.json`. Mudou a arte do site?
 * Atualize o arquivo com `corepack pnpm --filter web exec vitest run capas-app -u`.
 */
test("as capas do app são as do site", async () => {
  const capas = Object.fromEntries(
    GAMES.map((g) => [
      g.slug,
      VARIANTES.map((v) =>
        limpo(renderToStaticMarkup(<GameCover slug={g.slug} nome={g.nome} variante={v} />)),
      ),
    ]),
  );
  expect(Object.keys(capas)).toHaveLength(40);
  await expect(JSON.stringify(capas, null, 1) + "\n").toMatchFileSnapshot(
    "../../../mobile/src/catalog/capas.json",
  );
});
