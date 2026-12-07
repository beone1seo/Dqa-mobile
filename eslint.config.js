// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  // Input standard (docs/inputs.md): user input goes through src/components/ui (and the React Hook
  // Form bindings in src/components/form) only.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/ui/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: ['TextInput'],
              message:
                'Use the DQA input components (TextField, PasswordInput, PhoneInput, SearchInput, TextArea, OtpInput, or the Form* bindings) instead of TextInput. See docs/inputs.md.',
            },
            {
              name: 'react-native-gesture-handler',
              importNames: ['TextInput'],
              message: 'Use the DQA input components from src/components/ui. See docs/inputs.md.',
            },
          ],
        },
      ],
    },
  },
]);
