/**
 * Jest Configuration
 */

export default {
    testEnvironment: 'jsdom',
    moduleFileExtensions: ['js', 'json'],
    transform: {},
    testMatch: ['**/tests/**/*.test.js'],
    collectCoverageFrom: [
        'js/**/*.js',
        '!js/app.js',
        '!js/config.js',
    ],
    coverageThreshold: {
        global: {
            branches: 70,
            functions: 70,
            lines: 70,
            statements: 70,
        },
    },
};
