import { bodyLineLength } from './tools/commitlint/body-line-length.mjs';
import {
  footerLineLength,
  headerLength,
  subjectLength,
} from './tools/commitlint/generated-message.mjs';
import { noToolSignature } from './tools/commitlint/no-tool-signature.mjs';

// Conventional Commits, sujet en minuscules ≤ 72 caractères, et aucune signature d'outil.
// Seule exception : les longueurs dans les montées Dependabot (body-line-length, generated-message).
// Pas d'`ignores`, et les exemptions par défaut de commitlint sont coupées.
export default {
  extends: ['@commitlint/config-conventional'],
  defaultIgnores: false,
  plugins: [
    {
      rules: {
        'no-tool-signature': noToolSignature,
        'body-line-length': bodyLineLength,
        'header-length': headerLength,
        'subject-length': subjectLength,
        'footer-line-length': footerLineLength,
      },
    },
  ],
  rules: {
    'type-enum': [
      2,
      'always',
      ['feat', 'fix', 'docs', 'style', 'refactor', 'test', 'chore', 'ci', 'perf', 'revert'],
    ],
    'header-max-length': [0],
    'header-length': [2, 'always', 100],
    'subject-max-length': [0],
    'subject-length': [2, 'always', 72],
    'footer-max-line-length': [0],
    'footer-line-length': [2, 'always', 100],
    'subject-case': [2, 'always', 'lower-case'],
    'body-max-line-length': [0],
    'body-line-length': [2, 'always'],
    'no-tool-signature': [2, 'always'],
  },
};
