import js from '@eslint/js';
import tseslint from 'typescript-eslint';
export default tseslint.config(
 {ignores:['.next/**','node_modules/**','contracts/out/**']},
 js.configs.recommended,
 ...tseslint.configs.recommended,
 {languageOptions:{globals:{process:'readonly',console:'readonly',Buffer:'readonly',URL:'readonly',Blob:'readonly',Response:'readonly',fetch:'readonly',AbortSignal:'readonly',setTimeout:'readonly'}},rules:{'@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_',caughtErrors:'none',varsIgnorePattern:'^_'}]}}
);
