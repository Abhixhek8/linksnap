export default {
  testEnvironment: "node",
  testMatch: ["<rootDir>/services/*/tests/**/*.test.ts"],
  transform: { "^.+\\.ts$": ["ts-jest", { tsconfig: "<rootDir>/tsconfig.test.json" }] },
  // Fake environment variables, set before any app code is imported
  setupFiles: ["<rootDir>/jest.env.ts"],
  clearMocks: true,
};
