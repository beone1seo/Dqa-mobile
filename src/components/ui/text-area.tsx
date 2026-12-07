import { forwardRef, memo } from 'react';

import { TextField, type TextFieldProps, type TextInputHandle } from './text-field';

export type TextAreaProps = Omit<TextFieldProps, 'multiline'>;

/** Multi-line text field; same label, states and error handling as TextField. */
export const TextArea = memo(
  forwardRef<TextInputHandle, TextAreaProps>(function TextArea(props, ref) {
    return <TextField ref={ref} multiline {...props} />;
  }),
);
