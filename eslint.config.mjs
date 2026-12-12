import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: [
      'dist/**/*',
      'api/**/*',
      'node_modules/**/*',
      'src/**/*',
      'scripts/**/*',
      'public/**/*',
      'server.ts',
      'vite.config.ts',
      'firestore.rules.test.ts'
    ]
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
