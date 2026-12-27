module.exports = {
  preset: "jest-expo/android",
  setupFiles: ["./test/setup.ts"],
  testMatch: ["<rootDir>/src/**/*.test.{ts,tsx}"],
  // O primeiro teste de cada arquivo compila as bibliotecas: numa máquina ocupada (CI), 5 s não bastam.
  testTimeout: 20_000,
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },
};
