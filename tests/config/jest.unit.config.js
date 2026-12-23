module.exports = {
  rootDir: '../../',
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testMatch: [
    '**/tests/unit/**/*.test.ts',
    '**/tests/unit/**/*.spec.ts'
  ],
  transform: {
    '\\.(png|webp)$': '<rootDir>/tests/helpers/browserAssetTransform.cjs',
    '^.+\\.ts$': 'ts-jest',
    '/node_modules/(parse5|entities)/.+\\.js$': '<rootDir>/tests/helpers/jestHtmlParserTransform.cjs',
  },
  // Patched parse5 and entities ship ESM. Jest on Node 20 loads jsdom as CommonJS.
  transformIgnorePatterns: ['/node_modules/(?!parse5/|entities/)'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts', // Exclude main entry point from coverage
  ],
  coverageDirectory: 'coverage/unit',
  coverageReporters: ['text', 'lcov', 'html'],
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  testTimeout: 10000,
  // Match CI and leave capacity for the concurrent isolated integration shards.
  maxWorkers: 2,
  verbose: true,
  // Environment variables for unit tests
  testEnvironmentOptions: {
    NODE_ENV: 'test',
    PORT: '3001'
  }
};
