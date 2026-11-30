import js from '@eslint/js';
import pluginQuery from '@tanstack/eslint-plugin-query';
import pluginRouter from '@tanstack/eslint-plugin-router';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/dist/', '**/coverage/', 'apps/web/src/routeTree.gen.ts']),
  js.configs.recommended,
  // Reglas con información de tipos: detectan p. ej. promesas sin await.
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    // Los plugins de rutas son `async` por contrato de Fastify (FastifyPluginAsyncZod)
    // aunque solo registren rutas sin esperar nada.
    files: ['apps/api/src/modules/**/routes.ts'],
    rules: { '@typescript-eslint/require-await': 'off' },
  },
  {
    // Web: código de navegador. Reglas de los hooks de React y de TanStack (p. ej. una
    // variable que usa `queryFn` y falta en la clave, o el orden de `createFileRoute`,
    // que afecta a la inferencia de tipos).
    files: ['apps/web/**/*.{ts,tsx}'],
    extends: [
      reactHooks.configs.flat.recommended,
      pluginQuery.configs['flat/recommended'],
      pluginRouter.configs['flat/recommended'],
    ],
    languageOptions: { globals: globals.browser },
    rules: {
      // El router corta la navegación lanzando `redirect()` y `notFound()`, que no son `Error`.
      '@typescript-eslint/only-throw-error': [
        'error',
        {
          allow: [
            {
              from: 'package',
              package: '@tanstack/router-core',
              name: ['Redirect', 'NotFoundError'],
            },
          ],
        },
      ],
    },
  },
  {
    // Archivos de configuración en JS: fuera de los tsconfig, sin reglas de tipos.
    files: ['**/*.js', '**/*.mjs'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    // Imports y `export ... from` ordenados (grupos por defecto); `--fix` los ordena.
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
    },
  },
  // Siempre al final: desactiva las reglas de estilo que ya cubre Prettier.
  prettier,
);
