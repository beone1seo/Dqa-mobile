# DQA input standard: Mobile (Expo / React Native)

Every piece of user input in the app goes through the components in `src/components/ui`. Forms
connect them with the React Hook Form bindings in `src/components/form`. This applies to every
screen and feature, now and in the future. Feature code must not import `TextInput` from
`react-native` (or from gesture-handler). ESLint enforces this outside `src/components/ui`
with `no-restricted-imports`. If there is a real technical reason to break the rule, explain it in
a comment and disable the rule on that line only.

## States (one place: `src/components/ui/text-field.tsx`)

| State    | Look |
| -------- | ---- |
| normal   | border `colors.fieldBorder` (light blue) |
| focused  | **orange border** `colors.fieldBorderFocus` (= brand orange `palette.orange500`) |
| error    | red border `colors.danger`. **Error wins over focus**: a field with an error stays red while you correct it. |
| disabled | `colors.surfaceMuted` background, 70% opacity, not editable |

OTP boxes follow the same rules: the active box is orange and an error makes every box red.
Website and mobile use the same colours and the same priority rules.

## Components (`src/components/ui`)

| Component       | Use for | Notes |
| --------------- | ------- | ----- |
| `TextField`     | text, email, numbers, any single-line input | Base component; all the others wrap it. |
| `PasswordInput` | passwords | Eye toggle, secure entry, LTR value, OS autofill (`autoComplete`: `current-password` / `new-password`). |
| `PhoneInput`    | phone numbers | Phone keypad, `tel` autofill, LTR value aligned left, `call` icon. |
| `SearchInput`   | search boxes | Search return key, iOS clear button, `search` icon. Give it an `accessibilityLabel` when there is no `label`. |
| `TextArea`      | multi-line text | `minLines` (default 4), text aligned to the top. |
| `Checkbox`      | yes/no choices (e.g. consent) | Bind with `FormCheckbox` (boolean field). The label may contain nested pressable links, which do not toggle the box. Error wins over the normal state; checked is navy. |
| `OtpInput`      | one-time codes | Controlled: `value`, `onChange(digits)`, `onComplete`, `length` (default 6), `error`, `disabled`, `autoFocus`. OS code autofill; Arabic-Indic digits are converted to 0-9. |

### Common `TextField` props (all wrappers accept them)

- `label`, `icon` (Material Symbols name, shown in orange at the start).
- `error`: Arabic error message.
- `disabled`
- `loading`: spinner inside the field.
- `valueDirection`: `'rtl'` (default) or `'ltr'` for Latin values.
- `valueAlign`: `'right'` (default) or `'left'`.
- `multiline`, `minLines` (prefer `TextArea`).
- `endAccessory`: element at the end of the field.
- `children`: content under the field (e.g. the password strength card).
- Every other `TextInput` prop (`placeholder`, `keyboardType`, `autoComplete`, `returnKeyType`,
  `onSubmitEditing`, ...) is passed through. `ref` gives the `TextInput` instance (`focus()`, ...).

## Forms: React Hook Form (`src/components/form`)

React Native inputs have no DOM events, so forms use **`useController`** (the hook behind
`Controller`) through ready-made bindings. Their names match the ui components:
`FormTextField`, `FormPasswordInput`, `FormPhoneInput`, `FormSearchInput`, `FormTextArea`.

```tsx
const { field, submit, submitting, formError } = useAuthForm({ schema, defaultValues, apiFields, onValid });

<FormTextField label="البريد الإلكتروني" keyboardType="email-address" valueDirection="ltr" {...field('email')} />
// or, with any useForm():
<FormTextField control={control} name="email" label="البريد الإلكتروني" />
```

Each binding wires these props:

- `value` comes from `field.value`.
- `onChangeText` calls `field.onChange`, then `onValueChange` if one was given.
- `onBlur` calls `field.onBlur`. This drives blur validation.
- `error` comes from `fieldState.error` (client rules and server errors set with `setError`).
- `disabled` comes from `formState.isSubmitting`, unless you pass `disabled`.
- `ref` is shared with React Hook Form, so the first invalid field gets focus on submit. Your own
  `ref` still works, e.g. to focus the next field.

Rules:

- Validation runs **on blur**, then on every change while the user corrects the field
  (`mode: 'onTouched'`, `reValidateMode: 'onChange'`). Submit validates everything again. For
  cross-field rules, list them in `useAuthForm({ dependents: { password: ['confirmPassword'] } })`
  so the confirmation is re-checked once it has been touched.
- Never copy values, errors or the submitting flag into `useState`: read them from React Hook
  Form. Use `useWatch` only when the UI needs a live value (e.g. the password strength meter).
- **Custom inputs** without `onChangeText` (chips, `OtpInput` inside a form) use
  `useController` the same way: `field.onChange(value)`, `field.onBlur()`, `fieldState.error`.
- **Inputs outside a form** (e.g. the OTP screen, a search box) are plain controlled components:
  `value` plus `onChange` / `onChangeText`, with the state owned by the hook that needs it. Do not
  duplicate it.
