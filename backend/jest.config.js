module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    roots: ['<rootDir>/test'],
    testMatch: ['**/*.spec.ts', '**/*.e2e-spec.ts'],
    moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/src/$1',
    },
    collectCoverageFrom: [
        'src/**/*.ts',
        '!src/**/*.spec.ts',
        '!src/main.ts',
    ],
    coverageDirectory: 'coverage',
    testTimeout: 30000, // 30s para testes de integração
    setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
};
