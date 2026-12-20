import { defineConfig, globalIgnores } from "eslint/config";
import next from "@next/eslint-plugin-next";
import hooks from "eslint-plugin-react-hooks";
import react from "eslint-plugin-react-x";
import a11y from "eslint-plugin-jsx-a11y-x";
import imports from "eslint-plugin-import-x";
import tsParser from "@typescript-eslint/parser";

export default defineConfig([
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx}"],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: {
      "@next/next": next,
      "react-hooks": hooks,
      "react-x": react,
      "jsx-a11y": a11y,
      "import-x": imports,
    },
    rules: {
      ...next.configs["core-web-vitals"].rules,
      ...hooks.configs.recommended.rules,
      "react-x/no-missing-key": "error",
      "react-x/no-duplicate-key": "error",
      "import-x/no-anonymous-default-export": "warn",
      "jsx-a11y/alt-text": ["warn", { elements: ["img"], img: ["Image"] }],
      "jsx-a11y/aria-props": "warn",
      "jsx-a11y/aria-proptypes": "warn",
      "jsx-a11y/aria-unsupported-elements": "warn",
      "jsx-a11y/role-has-required-aria-props": "warn",
      "jsx-a11y/role-supports-aria-props": "warn",
    },
  },
  { files: ["**/*.{ts,tsx}"], languageOptions: { parser: tsParser } },
]);
