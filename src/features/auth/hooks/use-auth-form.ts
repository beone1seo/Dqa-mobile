import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch, type DefaultValues, type FieldValues, type Path, type Resolver } from 'react-hook-form';
import type { z } from 'zod';

import type { FormBinding } from '@/components/form/form-inputs';

import { applyApiError } from '../form-errors';

type AuthFormOptions<T extends FieldValues> = {
  schema: z.ZodType<T, T>;
  defaultValues: DefaultValues<T>;
  /** Fields whose server-side errors are shown under their inputs. */
  apiFields: readonly Path<T>[];
  onValid: (values: T) => Promise<void>;
  /** Form-level message shown when client validation fails (none by default). */
  invalidMessage?: string;
  /** Fields to re-validate (once touched) when another field changes, e.g. password -> confirmation. */
  dependents?: Partial<Record<Path<T>, Path<T>[]>>;
};

export function useAuthForm<T extends FieldValues>({ schema, defaultValues, apiFields, onValid, invalidMessage, dependents }: AuthFormOptions<T>) {
  const form = useForm<T>({
    resolver: zodResolver(schema) as Resolver<T>,
    defaultValues,
    mode: 'onTouched',
    reValidateMode: 'onChange',
  });
  const {
    control,
    handleSubmit,
    setError,
    trigger,
    getFieldState,
    formState: { errors, isSubmitting },
  } = form;
  // Live values for derived UI only (password strength meter, volume chips).
  const values = useWatch({ control });

  const submit = handleSubmit(
    async (data) => {
      try {
        await onValid(data);
      } catch (error) {
        applyApiError(error, apiFields, setError);
      }
    },
    invalidMessage ? () => setError('root.server', { type: 'validation', message: invalidMessage }) : undefined,
  );

  const field = (name: Path<T>): FormBinding<T> => {
    const related = dependents?.[name];
    return {
      control,
      name,
      ...(related && {
        onValueChange: () => {
          const touched = related.filter((dependent) => getFieldState(dependent).isTouched);
          if (touched.length) void trigger(touched);
        },
      }),
    };
  };

  return {
    form,
    values,
    field,
    /** Submits the form; safe to call from onPress / onSubmitEditing. */
    submit: () => void submit(),
    submitting: isSubmitting,
    formError: errors.root?.server?.message ?? null,
    formErrorCode: errors.root?.server?.type ?? null,
  };
}
