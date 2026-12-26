import { render, screen } from "@testing-library/react-native";
import { Stars } from "./Stars";

const desenhos = () => screen.container.queryAll((e) => e.type === "RNSVGPath");

test.each([
  [4.5, 4, 1],
  [4.8, 4, 1],
  [4.4, 4, 0],
  [5, 5, 0],
])(
  "nota %s: %s cheias e %s meia, desenhadas (a fonte do Android não tem a meia estrela)",
  async (nota, cheias, meias) => {
    await render(<Stars nota={nota} />);
    const label = `Nota ${nota.toFixed(1).replace(".", ",")} de 5`;
    expect(screen.getByLabelText(label)).toBeOnTheScreen();
    expect(desenhos()).toHaveLength(5 + cheias + meias);
    expect(screen.queryByText(/[★⯪]/)).toBeNull();
  },
);

test("sem nota", async () => {
  await render(<Stars nota={null} />);
  expect(screen.getByText("Sem avaliações")).toBeOnTheScreen();
});
