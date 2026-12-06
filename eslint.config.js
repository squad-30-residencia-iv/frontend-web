import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import hooks from 'eslint-plugin-react-hooks'
import a11y from 'eslint-plugin-jsx-a11y'
import globals from 'globals'

export default tseslint.config(
  { ignores: ['node_modules/**', 'dist/**', 'coverage/**', 'public/mockServiceWorker.js'] },
  {
    files: ['**/*.{js,mjs,ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    ...a11y.flatConfigs.recommended,
    files: ['src/**/*.tsx'],
    rules: {
      ...a11y.flatConfigs.recommended.rules,
      // Regiões nomeadas de tabelas precisam de foco para rolagem pelo teclado.
      'jsx-a11y/no-noninteractive-tabindex': ['error', { roles: ['region'] }],
      // `role` nos componentes de domínio representa analista/gestor, não ARIA.
      'jsx-a11y/aria-role': ['error', { ignoreNonDOM: true }],
    },
  },
)
