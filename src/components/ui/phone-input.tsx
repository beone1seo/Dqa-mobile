import { forwardRef, memo } from 'react';

import { TextField, type TextFieldProps, type TextInputHandle } from './text-field';

export type PhoneInputProps = Omit<TextFieldProps, 'keyboardType' | 'valueDirection'>;

/** Phone number field: phone keypad and autofill, Latin digits written left-to-right. */
export const PhoneInput = memo(
  forwardRef<TextInputHandle, PhoneInputProps>(function PhoneInput({ icon = 'call', valueAlign = 'left', ...props }, ref) {
    return (
      <TextField
        ref={ref}
        icon={icon}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        valueDirection="ltr"
        valueAlign={valueAlign}
        {...props}
      />
    );
  }),
);
