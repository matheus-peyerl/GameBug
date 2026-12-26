import { createHash } from "node:crypto";
import { clearFlags, hasVariant, saveFlags } from "./flags";

const ID = "0123456789abcdef";
const token = createHash("sha256").update(`nonce1:${ID}`).digest("hex").slice(0, 16);

describe("hasVariant", () => {
  test("liga só com o token certo; sem flags, desligado", async () => {
    expect(await hasVariant(ID)).toBe(false);
    await saveFlags({ nonce: "nonce1", tokens: ["ffffffffffffffff", token] });
    expect(await hasVariant(ID)).toBe(true);
    expect(await hasVariant("fedcba9876543210")).toBe(false);
    await saveFlags({ nonce: "nonce2", tokens: [token] });
    expect(await hasVariant(ID)).toBe(false);
    await clearFlags();
    expect(await hasVariant(ID)).toBe(false);
  });
});
