import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "backend/dist"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
    },
  },
  {
    // Componentes do shadcn e contextos exportam também constantes e hooks
    files: ["src/presentation/shared/ui/**", "src/presentation/contexts/**"],
    rules: { "react-refresh/only-export-components": "off" },
  },
  {
    // Corpo de resposta nos testes da API
    files: ["backend/test/**"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
);
