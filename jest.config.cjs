module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  testMatch: ["**/server/**/?(*.)+(spec|test).[tj]s?(x)"],
  setupFilesAfterEnv: ["<rootDir>/server/tests/jest.setup.ts"],
  verbose: true,
  // Run tests serially to avoid DB connection exhaustion in local runs
  maxWorkers: 1,
  moduleFileExtensions: ["ts", "tsx", "js", "json"],
  moduleNameMapper: {
    "^@shared/(.*)$": "<rootDir>/shared/$1",
    "^@/(.*)$": "<rootDir>/$1",
  },
  globalTeardown: "<rootDir>/server/tests/jest.teardown.ts",
  globalSetup: "<rootDir>/server/tests/jest.global-setup.ts",
};
