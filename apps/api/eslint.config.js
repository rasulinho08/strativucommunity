import base from '../../eslint.config.js';

export default [
  ...base,
  {
    // Nest relies on runtime class references for dependency injection, so a class
    // used only as a constructor parameter type must stay a value import.
    files: ['src/**/*.ts', 'test/**/*.ts'],
    rules: {
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
];
