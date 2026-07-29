import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * O QUE FAZ: Arquivo de configuração do ESLint (Linter), responsável por garantir a qualidade e padronização do código.
 * POR QUE: Usamos o linter para que o código siga as melhores práticas (Clean Code) e para barrar erros antes mesmo de rodarmos o projeto.
 */
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Sobrescreve as pastas padrão que o eslint deve ignorar
  globalIgnores([
    // Pastas padrão ignoradas pelo eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
