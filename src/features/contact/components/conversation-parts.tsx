import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { contactApi, type ContactStatus, type Conversation, type ConversationMessage, type ConversationSummary } from '@/api/contact';
import { FormTextArea } from '@/components/form/form-inputs';
import { AppText, SINGLE_LINE_LABEL } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Skeleton, SkeletonGroup, SkeletonText } from '@/components/ui/skeleton';
import { colors, fontFamily, palette, radius, spacing } from '@/design-system';
import { FormAlert } from '@/features/auth/components/auth-bits';
import { useAuthForm } from '@/features/auth/hooks/use-auth-form';
import { DOCS } from '@/features/documents/components/document-parts';
import { destinationHref } from '@/features/notifications/destinations';
import { relativeTime } from '@/features/notifications/format';

import { CONTACT_MESSAGE_MAX, replySchema, type ReplyValues } from '../contact-form';

const STATUS_TONES: Record<ContactStatus, { background: string; text: string }> = {
  new: { background: '#FFEDE8', text: palette.orange700 },
  in_progress: { background: '#E3ECFF', text: palette.navy700 },
  replied: { background: '#E6F4EC', text: '#12704A' },
};

function StatusTag({ status, label }: { status: ContactStatus; label: string }) {
  const tone = STATUS_TONES[status] ?? STATUS_TONES.new;
  return (
    <View style={[styles.tag, { backgroundColor: tone.background }]}>
      <AppText {...SINGLE_LINE_LABEL} style={[styles.tagText, { color: tone.text }]}>
        {label}
      </AppText>
    </View>
  );
}

const titleOf = (item: ConversationSummary) => item.service?.title ?? item.topicLabel;

export const ConversationCard = memo(function ConversationCard({ item, onPress }: { item: ConversationSummary; onPress: (item: ConversationSummary) => void }) {
  return (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      accessibilityLabel={`${titleOf(item)}، ${item.statusLabel}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.head}>
        <AppText style={styles.title} numberOfLines={2}>
          {titleOf(item)}
        </AppText>
        <StatusTag status={item.status} label={item.statusLabel} />
      </View>
      <AppText style={styles.preview} numberOfLines={2}>
        {`${item.lastAuthor === 'team' ? 'فريق دقة' : 'أنت'}: ${item.preview}`}
      </AppText>
      <AppText style={styles.meta}>{`⁦${item.number}⁩ · ${relativeTime(item.lastMessageAt)}`}</AppText>
    </Pressable>
  );
});

export function ConversationsSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل رسائلك" style={styles.list}>
      {[0, 1, 2, 3].map((index) => (
        <View key={index} style={styles.card}>
          <SkeletonText lineHeight={24} width="60%" />
          <SkeletonText lineHeight={20} width="90%" />
          <SkeletonText lineHeight={18} width="40%" />
        </View>
      ))}
    </SkeletonGroup>
  );
}

export function ConversationSkeleton() {
  return (
    <SkeletonGroup label="جارٍ تحميل المحادثة" style={styles.list}>
      <View style={styles.card}>
        <SkeletonText lineHeight={24} width="60%" />
        <SkeletonText lineHeight={18} width="40%" />
      </View>
      <Skeleton height={110} radius={radius.lg} />
      <Skeleton height={150} radius={radius.lg} />
    </SkeletonGroup>
  );
}

/** One message; a team reply can carry a button to the place the team chose. */
function MessageBubble({ message }: { message: ConversationMessage }) {
  const team = message.author === 'team';
  const { destination } = message;
  return (
    <View style={[styles.bubble, team ? styles.bubbleTeam : styles.bubbleMine]}>
      <View style={styles.head}>
        <AppText {...SINGLE_LINE_LABEL} style={styles.author}>
          {team ? 'فريق دقة' : 'أنت'}
        </AppText>
        <AppText {...SINGLE_LINE_LABEL} style={styles.meta}>
          {relativeTime(message.createdAt)}
        </AppText>
      </View>
      <AppText style={styles.body}>{message.body}</AppText>
      {destination && (
        <Pressable
          onPress={() => router.push(destinationHref(destination))}
          accessibilityRole="button"
          accessibilityLabel={destination.label}
          style={({ pressed }) => [styles.destination, pressed && styles.pressed]}>
          <AppText style={styles.destinationText}>{destination.label}</AppText>
          <Icon name="chevron_left" size={18} color="textPrimary" direction="ltr" />
        </Pressable>
      )}
    </View>
  );
}

export function ConversationThread({ conversation }: { conversation: Conversation }) {
  return (
    <>
      <View style={styles.card}>
        <View style={styles.head}>
          <AppText style={styles.title} accessibilityRole="header">
            {titleOf(conversation)}
          </AppText>
          <StatusTag status={conversation.status} label={conversation.statusLabel} />
        </View>
        <AppText style={styles.meta}>{`رسالة رقم ⁦${conversation.number}⁩`}</AppText>
      </View>
      {conversation.messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}
    </>
  );
}

export function ReplyForm({ id, onSent }: { id: string; onSent: (conversation: Conversation) => void }) {
  const { form, field, submit, submitting, formError } = useAuthForm<ReplyValues>({
    schema: replySchema,
    defaultValues: { body: '' },
    apiFields: ['body'],
    onValid: async ({ body }) => {
      const { message } = await contactApi.reply(id, body.trim());
      form.reset({ body: '' });
      onSent(message);
    },
  });
  return (
    <View style={styles.card}>
      <FormTextArea label="اكتب ردك" placeholder="اكتب رسالتك لفريق دقة..." minLines={3} maxLength={CONTACT_MESSAGE_MAX} {...field('body')} />
      <FormAlert message={formError} />
      <Button label="إرسال الرد" variant="strong" icon="send" loading={submitting} onPress={submit} />
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  list: { gap: spacing.sm },
  card: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: DOCS.cardBorder, backgroundColor: colors.background },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  title: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 15, lineHeight: 24, color: colors.textPrimary },
  preview: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[400], fontSize: 13, lineHeight: 21, color: colors.textSecondary },
  meta: { fontFamily: fontFamily.arabic[400], fontSize: 12, lineHeight: 19, color: colors.textSecondary },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  tagText: { fontFamily: fontFamily.arabic[700], fontSize: 11.5, lineHeight: 18 },

  bubble: { alignSelf: 'stretch', gap: spacing.xs, padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: DOCS.cardBorder },
  bubbleMine: { backgroundColor: colors.background, marginEnd: spacing.xl },
  bubbleTeam: { backgroundColor: '#EAF1FF', marginStart: spacing.xl },
  author: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 13, lineHeight: 21, color: colors.textPrimary },
  body: { alignSelf: 'stretch', fontFamily: fontFamily.arabic[400], fontSize: 14, lineHeight: 23, color: colors.textPrimary },
  destination: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: palette.orange400,
  },
  destinationText: { flex: 1, fontFamily: fontFamily.arabic[700], fontSize: 13.5, lineHeight: 21, color: palette.navy700 },
});
