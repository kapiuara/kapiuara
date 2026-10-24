import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";
import globals from "globals";

// Misma base que packages/ui/eslint.config.js, sin los plugins de React (acá no hay React).
export default tseslint.config(
  { ignores: ["dist", "node_modules", "**/*.d.ts"] },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ["src/**/*.ts"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "module",
      globals: { ...globals.browser },
    },
    rules: {
      // `_`-prefixed names are intentional (destructure-to-omit, unused args).
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "no-useless-assignment": "warn",
    },
  },

  // Library API: named exports only.
  {
    files: ["src/**/*.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "ExportDefaultDeclaration",
          message: "Use named exports only: @kapiuara/tokens has no default exports.",
        },
        {
          selector: "ExportSpecifier[exported.name='default']",
          message: "Use named exports only: @kapiuara/tokens has no default exports.",
        },
      ],
    },
  },

  // Node-land files (build config, tooling, the tokens.ts generator).
  {
    files: ["*.config.{ts,js}", "scripts/**/*.mjs"],
    languageOptions: { globals: { ...globals.node } },
  },

  prettier,
);
