import { render, screen } from "@testing-library/react-native";
import { GAMES } from "../../../api/src/catalog/data/games";
import CAPAS from "../catalog/capas.json";
import { GameCover } from "./GameCover";

test("todo jogo do catálogo tem capa e 3 imagens", () => {
  const capas = CAPAS as Record<string, string[]>;
  expect(Object.keys(capas).sort()).toEqual(GAMES.map((g) => g.slug).sort());
  for (const [slug, imagens] of Object.entries(capas)) {
    expect([slug, imagens.length]).toEqual([slug, 4]);
    for (const svg of imagens) expect(svg).toMatch(/^<svg .*<\/svg>$/s);
  }
});

test("nome acessível igual ao do site; slug desconhecido não quebra", async () => {
  await render(<GameCover slug="vale-dos-ecos" nome="Vale dos Ecos" />);
  expect(screen.getByLabelText("Capa de Vale dos Ecos")).toBeOnTheScreen();
  await screen.rerender(<GameCover slug="nao-existe" nome="Novo" variante={2} />);
  expect(screen.getByLabelText("Imagem 2 de Novo")).toBeOnTheScreen();
});
