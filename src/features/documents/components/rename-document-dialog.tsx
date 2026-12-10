import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import type { CustomerDocument } from '@/api/documents';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { DirectionView } from '@/components/ui/direction-view';
import { TextField } from '@/components/ui/text-field';
import { colors, fontFamily, radius, spacing } from '@/design-system';

import { errorMessage } from '../use-documents';

export function documentNameError(value: string): string | null {
  const name = value.trim();
  if (name.length < 2) return 'اسم المستند يجب ألا يقل عن حرفين';
  if (name.length > 80) return 'اسم المستند يجب ألا يزيد عن 80 حرفاً';
  return null;
}

/** "إعادة تسمية": the new name is saved by the backend before the dialog closes. */
export function RenameDocumentDialog({
  document,
  onClose,
  onRename,
}: {
  document: CustomerDocument | null;
  onClose: () => void;
  onRename: (id: string, name: string) => Promise<void>;
}) {
  return (
    <Modal visible={!!document} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {document && <RenameForm key={document.id} document={document} onClose={onClose} onRename={onRename} />}
    </Modal>
  );
}

function RenameForm({ document, onClose, onRename }: { document: CustomerDocument; onClose: () => void; onRename: (id: string, name: string) => Promise<void> }) {
  const [name, setName] = useState(document.name);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const invalid = documentNameError(name);
    if (invalid) return setError(invalid);
    if (name.trim() === document.name) return onClose();
    setSaving(true);
    try {
      await onRename(document.id, name.trim());
      onClose();
    } catch (failure) {
      setError(errorMessage(failure, 'تعذر حفظ الاسم، حاول مرة أخرى'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={saving ? undefined : onClose} accessibilityRole="button" accessibilityLabel="إغلاق" />
      <DirectionView direction="rtl" style={styles.card}>
        <AppText style={styles.title} accessibilityRole="header">
          إعادة تسمية المستند
        </AppText>
        <TextField
          label="اسم المستند"
          value={name}
          onChangeText={(value) => {
            setName(value);
            if (error) setError(null);
          }}
          error={error}
          maxLength={80}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={() => void save()}
          disabled={saving}
        />
        <View style={styles.actions}>
          <Button variant="strong" label="حفظ" loading={saving} onPress={() => void save()} />
          <Button variant="secondary" label="إلغاء" disabled={saving} onPress={onClose} />
        </View>
      </DirectionView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(8, 26, 51, 0.45)' },
  card: { gap: spacing.sm, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.background },
  title: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[700], fontSize: 17, lineHeight: 26, color: colors.textPrimary },
  actions: { gap: spacing.xs, marginTop: spacing.xs },
});
