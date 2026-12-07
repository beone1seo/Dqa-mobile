import { forwardRef, memo } from 'react';

import { TextField, type TextFieldProps, type TextInputHandle } from './text-field';

export type SearchInputProps = Omit<TextFieldProps, 'multiline'>;

/** Search field: search return key, clear button (iOS), no autocorrect. Give it an accessibilityLabel when there is no label. */
export const SearchInput = memo(
  forwardRef<TextInputHandle, SearchInputProps>(function SearchInput({ icon = 'search', ...props }, ref) {
    return (
      <TextField
        ref={ref}
        icon={icon}
        returnKeyType="search"
        enterKeyHint="search"
        inputMode="search"
        clearButtonMode="while-editing"
        autoCorrect={false}
        autoComplete="off"
        role="searchbox"
        {...props}
      />
    );
  }),
);
