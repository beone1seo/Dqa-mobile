import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/design-system';

import { AppText } from './app-text';
import { Icon } from './icon';

export type CheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /**
   * Label. Plain text, or text with nested pressable <AppText> links (e.g. to the legal documents):
   * pressing a link follows it and does not toggle the box.
   */
  children: ReactNode;
  /** Accessible name of the box (the visible label may contain links). */
  accessibilityLabel: string;
  error?: string | null;
  disabled?: boolean;
  onBlur?: () => void;
};

/**
 * Checkbox of the DQA input standard (docs/inputs.md): error (red) wins over the normal state
 * (light blue border); checked is navy; disabled is muted. Pressing the box or the label text
 * toggles it.
 */
export function Checkbox({ checked, onChange, children, accessibilityLabel, error, disabled = false, onBlur }: CheckboxProps) {
  const toggle = () => {
    onChange(!checked);
    onBlur?.();
  };
  const borderColor = checked ? colors.primaryStrong : error ? colors.danger : colors.fieldBorder;

  return (
    <View style={disabled && styles.disabled}>
      <View style={styles.row}>
        <Pressable
          onPress={toggle}
          disabled={disabled}
          hitSlop={10}
          accessibilityRole="checkbox"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{ checked, disabled }}
          accessibilityHint={error ?? undefined}
          style={[styles.box, { borderColor }, checked && styles.boxChecked]}>
          {checked && <Icon name="check" size={16} color="onPrimary" />}
        </Pressable>
        <AppText variant="label" color="textSecondary" style={styles.label} onPress={disabled ? undefined : toggle} suppressHighlighting>
          {children}
        </AppText>
      </View>
      {!!error && (
        <AppText variant="caption" color="danger" style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  box: {
    width: 22,
    height: 22,
    marginTop: 0,
    borderRadius: 6,
    borderWidth: 1.5,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    backgroundColor: colors.primaryStrong,
  },
  label: {
    flex: 1,
    lineHeight: 22,
  },
  error: {
    marginTop: 4,
  },
  disabled: {
    opacity: 0.7,
  },
});
