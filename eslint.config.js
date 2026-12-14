import js from '@eslint/js';
import globals from 'globals';

/** @type {import('eslint').Linter.Config[]} */
export default [
    {
        ignores: [
            'node_modules/**',
            'dist/**',
            'js/**',
            'vendor/**',
            'public/vendor/**',
            'היסטוריית קבצים/**',
        ],
    },
    {
        files: ['src/**/*.js', 'public/sw.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: {
                ...globals.browser,
                $: 'readonly',
                $$: 'readonly',
                $1: 'readonly',
                createElement: 'readonly',
                into: 'readonly',
            },
        },
        rules: js.configs.recommended.rules,
    },
    {
        files: ['tests/**/*.js', '*.config.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: globals.node,
        },
        rules: js.configs.recommended.rules,
    },
];
