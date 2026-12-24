/* eslint-disable */
// Jest configuration leveraging Next.js SWC transform via next/jest.
// This fixes JSX/TSX parsing issues encountered after removing Babel.
const nextJest = require('next/jest');

const createJestConfig = nextJest({
  dir: './',
});

/** @type {import('jest').Config} */
const customJestConfig = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // react-markdown and remark-gfm are ESM-only; stub them so Jest (CommonJS) doesn't choke
    'react-markdown': '<rootDir>/src/__mocks__/react-markdown.tsx',
    'remark-gfm': '<rootDir>/src/__mocks__/remark-gfm.ts',
  },
  testMatch: ['**/__tests__/**/*.(ts|tsx)', '**/?(*.)+(test|spec).(ts|tsx)'],
  // Covers src/app too: SonarCloud counts any file missing from this report as
  // untested, and the API routes there do have tests.
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.d.ts'],
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'json'],
  coverageThreshold: {
    global: {
      // Raised thresholds after expanding test coverage across UI, upload, dummy components
      // Updated after provider + utility + mock-data tests; keep conservative buffer below current (~71/57/70/73)
      statements: 65,
      branches: 52,
      functions: 62,
      lines: 66,
    },
  },
};

module.exports = createJestConfig(customJestConfig);
