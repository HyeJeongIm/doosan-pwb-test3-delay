import tseslint from '@typescript-eslint/eslint-plugin';
import parser from '@typescript-eslint/parser';
export default [{files:['src/**/*.{ts,tsx}'],languageOptions:{parser,parserOptions:{ecmaVersion:2020,sourceType:'module',ecmaFeatures:{jsx:true}}},plugins:{'@typescript-eslint':tseslint},rules:{}}];
