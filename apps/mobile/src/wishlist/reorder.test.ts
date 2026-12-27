import { dropIndex, mover } from "./reorder";

// Três linhas de alturas diferentes, com 16 de espaço.
const LINHAS = [
  { y: 0, height: 100 },
  { y: 116, height: 200 },
  { y: 332, height: 100 },
];

test.each([
  [0, 0, 0],
  [0, 100, 0],
  [0, 170, 1],
  [0, 340, 2],
  [0, 9999, 2],
  [2, -170, 1],
  [2, -9999, 0],
  [1, -200, 0],
  [1, 200, 2],
])("a linha %i arrastada %i cai na posição %i", (de, dy, para) => {
  expect(dropIndex(LINHAS, de, dy)).toBe(para);
});

test("mover leva o item sem perder nenhum", () => {
  expect(mover([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
  expect(mover([1, 2, 3], 2, 0)).toEqual([3, 1, 2]);
  expect(mover([1, 2, 3], 1, 1)).toEqual([1, 2, 3]);
});
