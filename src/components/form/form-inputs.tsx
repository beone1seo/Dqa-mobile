import { useCallback, type Ref } from 'react';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';

import { Checkbox, type CheckboxProps } from '@/components/ui/checkbox';
import { PasswordInput, type PasswordInputProps } from '@/components/ui/password-input';
import { PhoneInput, type PhoneInputProps } from '@/components/ui/phone-input';
import { SearchInput, type SearchInputProps } from '@/components/ui/search-input';
import { TextArea, type TextAreaProps } from '@/components/ui/text-area';
import { TextField, type TextFieldProps, type TextInputHandle } from '@/components/ui/text-field';

/**
 * React Hook Form bindings for the DQA inputs (global input standard, docs/inputs.md).
 *
 * Each component connects one input to a form field through `useController`:
 *   - value         <- field.value
 *   - onChangeText  -> field.onChange   (then `onValueChange`, e.g. re-validate a confirmation field)
 *   - onBlur        -> field.onBlur     (blur validation, per the form's `mode`)
 *   - error         <- fieldState.error.message (client rules and server errors set with setError)
 *   - disabled      <- formState.isSubmitting, unless `disabled` is passed
 *   - ref           -> field.ref        (RHF focuses the first invalid field on submit)
 * No value / error / submitting state is duplicated in components.
 *
 * Usage: <FormTextField control={control} name="email" label="..." />, or spread the binding a
 * form hook returns: <FormTextField label="..." {...field('email')} />.
 */
export type FormBinding<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  /** Called after every change, e.g. to re-validate dependent fields that were already touched. */
  onValueChange?: () => void;
};

type Bound = 'value' | 'onChangeText' | 'error';

export type FormInputProps<T extends FieldValues, P> = Omit<P, Bound> &
  FormBinding<T> & {
    ref?: Ref<TextInputHandle>;
  };

function assignRef<V>(ref: Ref<V> | undefined, value: V | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as { current: V | null }).current = value;
}

type BindableProps = { onBlur?: TextFieldProps['onBlur']; disabled?: boolean; ref?: Ref<TextInputHandle> };

/** Shared binding used by every Form* component. */
function useFormInput<T extends FieldValues>(
  { control, name, onValueChange }: FormBinding<T>,
  { onBlur, disabled, ref }: BindableProps,
) {
  const { field, fieldState, formState } = useController({ control, name });
  const { ref: fieldRef, onChange, onBlur: fieldOnBlur } = field;

  const setRef = useCallback(
    (instance: TextInputHandle | null) => {
      fieldRef(instance);
      assignRef(ref, instance);
    },
    [fieldRef, ref],
  );

  return {
    ref: setRef,
    value: (field.value as string | null | undefined) ?? '',
    onChangeText: (text: string) => {
      onChange(text);
      onValueChange?.();
    },
    onBlur: ((event) => {
      fieldOnBlur();
      onBlur?.(event);
    }) as NonNullable<TextFieldProps['onBlur']>,
    error: fieldState.error?.message,
    disabled: disabled ?? formState.isSubmitting,
  };
}

export function FormTextField<T extends FieldValues>({ control, name, onValueChange, onBlur, disabled, ref, ...props }: FormInputProps<T, TextFieldProps>) {
  const bound = useFormInput({ control, name, onValueChange }, { onBlur, disabled, ref });
  return <TextField {...props} {...bound} />;
}

export function FormPasswordInput<T extends FieldValues>({ control, name, onValueChange, onBlur, disabled, ref, ...props }: FormInputProps<T, PasswordInputProps>) {
  const bound = useFormInput({ control, name, onValueChange }, { onBlur, disabled, ref });
  return <PasswordInput {...props} {...bound} />;
}

export function FormPhoneInput<T extends FieldValues>({ control, name, onValueChange, onBlur, disabled, ref, ...props }: FormInputProps<T, PhoneInputProps>) {
  const bound = useFormInput({ control, name, onValueChange }, { onBlur, disabled, ref });
  return <PhoneInput {...props} {...bound} />;
}

export function FormSearchInput<T extends FieldValues>({ control, name, onValueChange, onBlur, disabled, ref, ...props }: FormInputProps<T, SearchInputProps>) {
  const bound = useFormInput({ control, name, onValueChange }, { onBlur, disabled, ref });
  return <SearchInput {...props} {...bound} />;
}

/**
 * Checkbox bound to a boolean form field: checked <- field.value, toggle -> field.onChange (+ blur,
 * so "onTouched" validation runs), error <- fieldState, disabled <- isSubmitting.
 */
export function FormCheckbox<T extends FieldValues>({
  control,
  name,
  onValueChange,
  disabled,
  ...props
}: FormBinding<T> & Omit<CheckboxProps, 'checked' | 'onChange' | 'onBlur' | 'error'>) {
  const { field, fieldState, formState } = useController({ control, name });
  return (
    <Checkbox
      {...props}
      checked={field.value === true}
      onChange={(checked) => {
        field.onChange(checked);
        onValueChange?.();
      }}
      onBlur={field.onBlur}
      error={fieldState.error?.message}
      disabled={disabled ?? formState.isSubmitting}
    />
  );
}

export function FormTextArea<T extends FieldValues>({ control, name, onValueChange, onBlur, disabled, ref, ...props }: FormInputProps<T, TextAreaProps>) {
  const bound = useFormInput({ control, name, onValueChange }, { onBlur, disabled, ref });
  return <TextArea {...props} {...bound} />;
}
