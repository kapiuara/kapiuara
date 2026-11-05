import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import prettier from "eslint-config-prettier";
import globals from "globals";

export default tseslint.config(
  { ignores: ["dist", "dist-demo", "node_modules", "playwright-report", "test-results", "**/*.d.ts"] },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Library + demo source.
  {
    files: ["src/**/*.{ts,tsx}", "demo/**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "module",
      globals: { ...globals.browser },
    },
    rules: {
      // Battle-tested hooks rules: these catch real stale-closure / conditional-hook bugs.
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      // The rest of react-hooks v7 (refs, set-state-in-effect, purity, immutability, ...)
      // enforce the React Compiler programming model. We don't use React Compiler, so
      // those patterns are valid here; re-enable them if/when we adopt the compiler.

      // `_`-prefixed names are intentional (destructure-to-omit, unused args).
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],

      // Defensive initialization before a conditional assignment is fine; flag, don't block.
      "no-useless-assignment": "warn",
    },
  },

  // Deprecations: library and demo code use only canonical names (a deprecated alias stays for
  // apps until 1.0). Type-aware, so it only runs where it pays: not on tests (they exercise the
  // aliases on purpose) nor on barrels (re-exporting an alias is the alias).
  {
    files: ["src/**/*.{ts,tsx}", "demo/**/*.{ts,tsx}"],
    ignores: ["**/*.test.{ts,tsx}", "src/test/**", "src/**/index.ts"],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: { "@typescript-eslint/no-deprecated": "error" },
  },

  // Library API: named exports only (one canonical name per component, tree-shake friendly).
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportDefaultDeclaration",
          message: "Use named exports only: @kapiuara/ui has no default exports.",
        },
        {
          selector: "ExportSpecifier[exported.name='default']",
          message: "Use named exports only: @kapiuara/ui has no default exports.",
        },
      ],
    },
  },

  // Demo is an app: react-refresh is a dev-only HMR nicety, not correctness.
  {
    files: ["demo/**/*.{ts,tsx}"],
    plugins: reactRefresh.configs.vite.plugins,
    rules: { "react-refresh/only-export-components": "warn" },
  },

  // Node-land files (build config, tooling).
  {
    files: ["*.config.{ts,js}", "vitest.config.ts", "visual/**/*.ts"],
    languageOptions: { globals: { ...globals.node } },
  },

  // Tests run under jsdom + vitest globals.
  {
    files: ["src/**/*.test.{ts,tsx}"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },

  prettier,
);
