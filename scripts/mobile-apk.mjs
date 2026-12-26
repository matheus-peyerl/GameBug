// Gera apps/mobile/dist/gamebug.apk dentro do Docker: corepack pnpm mobile:apk
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const docker = (args, stdio) => spawnSync("docker", args, { cwd: raiz, stdio }).status;

if (docker(["info"], "ignore") !== 0) {
  console.error("O Docker não respondeu. Abra o Docker Desktop e tente de novo.");
  process.exit(1);
}
const status = docker(
  ["build", "-f", "apps/mobile/Dockerfile", "--target", "apk", "--output", "apps/mobile/dist", "."],
  "inherit",
);
if (status === 0) console.log("Pronto: apps/mobile/dist/gamebug.apk");
process.exit(status ?? 1);
