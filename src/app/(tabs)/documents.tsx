import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState, type ReactElement } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isApiClientError } from '@/api';
import { DOCUMENT_LOCKED, type CustomerDocument, type DocumentRequestLink } from '@/api/documents';
import { useTabBarInset } from '@/components/navigation/bottom-tab-bar';
import { DirectionView } from '@/components/ui/direction-view';
import { SearchInput } from '@/components/ui/search-input';
import { Toast } from '@/components/ui/toast';
import { useAuth } from '@/context/auth-context';
import { colors, pageGutter, spacing } from '@/design-system';
import { DocumentActionsMenu, type DocumentAction } from '@/features/documents/components/document-actions-menu';
import { DocumentCard, type MenuAnchor } from '@/features/documents/components/document-card';
import {
  DocumentCardSkeleton,
  DOCS,
  DocumentsEmptyBanner,
  DocumentsEmptyState,
  DocumentsHeader,
  DocumentsMessage,
  DocumentsOverview,
  DocumentsScreenSkeleton,
  FilterChips,
  PillButton,
  TextAction,
} from '@/features/documents/components/document-parts';
import { RenameDocumentDialog } from '@/features/documents/components/rename-document-dialog';
import { saveDocument, viewDocument } from '@/features/documents/document-files';
import { takeDocumentNotice } from '@/features/documents/documents-events';
import { DOCUMENT_CATEGORIES } from '@/features/documents/documents-meta';
import { errorMessage, useDocuments } from '@/features/documents/use-documents';
import { OutlinePill } from '@/features/reviews/components/review-parts';

/**
 * "مستنداتي", matching the website's page: the signed-in customer's own documents from the backend
 * (GET /api/documents, /summary), never sample data.
 *
 *  - first load: contextual skeleton (figures, actions, chips, cards); later refreshes (focus,
 *    pull to refresh, after an upload / rename / delete) keep the list on screen;
 *  - no documents: the empty card of reference مستنداتي 1 with "إضافة أول مستند";
 *  - documents: introduction, real count and used space, "إضافة مستند جديد", name search, category
 *    chips with counts, cards with view / download / delete and a menu (rename, send for review),
 *    more pages on scroll;
 *  - error: message and retry; guests: sign-in prompt (documents belong to an account).
 * The floating tab bar stays visible; the list pads its end so the last card scrolls above it.
 */
export default function DocumentsScreen() {
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const signedIn = auth.status === 'authenticated';
  const docs = useDocuments();
  const { refresh } = docs;
  const bottomPadding = useTabBarInset(spacing.lg);

  const [menu, setMenu] = useState<{ document: CustomerDocument; anchor: MenuAnchor } | null>(null);
  const [renaming, setRenaming] = useState<CustomerDocument | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const hideNotice = useCallback(() => setNotice(null), []);

  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return;
      const saved = takeDocumentNotice();
      if (saved) setNotice(saved);
      void refresh();
    }, [signedIn, refresh]),
  );

  const back = useCallback(() => router.navigate('/'), []);
  const add = useCallback(() => router.push('/documents/new'), []);
  // Review requests (entry A): a new request, optionally with documents already chosen, and the list.
  const review = useCallback((documentIds?: string[]) => router.push({ pathname: '/reviews/new', params: documentIds?.length ? { documentIds: documentIds.join(',') } : {} }), []);
  const openRequests = useCallback(() => router.navigate('/requests'), []);
  const openRequest = useCallback((request: DocumentRequestLink) => router.push({ pathname: '/reviews/[id]', params: { id: request.id } }), []);
  const openMenu = useCallback((document: CustomerDocument, anchor: MenuAnchor) => setMenu({ document, anchor }), []);

  const runAction = useCallback(
    (action: DocumentAction, document: CustomerDocument) => {
      if (action === 'view') {
        viewDocument(document).catch((error: unknown) => Alert.alert('تعذر فتح المستند', errorMessage(error, 'تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.')));
      } else if (action === 'download') {
        setDownloading(document.id);
        saveDocument(document)
          .then((result) => result === 'saved' && setNotice('تم حفظ المستند على جهازك'))
          .catch((error: unknown) => Alert.alert('تعذر تحميل المستند', errorMessage(error, 'تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.')))
          .finally(() => setDownloading(null));
      } else if (action === 'review') {
        review([document.id]);
      } else if (action === 'rename') {
        setRenaming(document);
      } else if (document.locked) {
        const numbers = document.requests.filter((request) => request.locksDeletion).map((request) => request.number);
        Alert.alert(
          'لا يمكن حذف هذا المستند الآن',
          `المستند قيد المراجعة${numbers.length ? ` ضمن الطلب ${numbers.join('، ')}` : ''}. يمكنك حذفه بعد انتهاء مرحلة المراجعة، ويمكنك تعديل اسمه الآن.`,
        );
      } else {
        const attached = document.requests.map((request) => request.number);
        const historyNote = attached.length ? `\n\nالمستند مرفق بالطلب ${attached.join('، ')}؛ سيبقى اسمه في سجل الطلب فقط.` : '';
        Alert.alert('حذف المستند؟', `سيتم حذف "${document.name}" نهائياً من حسابك على التطبيق والموقع، ولا يمكن استرجاعه.${historyNote}`, [
          { text: 'إلغاء', style: 'cancel' },
          {
            text: 'حذف',
            style: 'destructive',
            onPress: () =>
              void docs
                .remove(document.id)
                .then(() => setNotice('تم حذف المستند'))
                .catch((error: unknown) =>
                  isApiClientError(error) && error.code === DOCUMENT_LOCKED
                    ? (Alert.alert('لا يمكن حذف هذا المستند الآن', error.message || 'المستند قيد المراجعة حالياً. يمكنك حذفه بعد انتهاء مرحلة المراجعة.'), void docs.refresh())
                    : Alert.alert('تعذر حذف المستند', errorMessage(error, 'حاول مرة أخرى.')),
                ),
          },
        ]);
      }
    },
    [docs, review],
  );

  let body: ReactElement;
  if (!signedIn) {
    body = (
      <View style={styles.padded}>
        <DocumentsMessage
          icon="folder_open"
          title="سجّل الدخول لعرض مستنداتك"
          text="احتفظ بمستنداتك وملفاتك في مكان واحد بعد تسجيل الدخول إلى حسابك."
          action={<TextAction label="تسجيل الدخول" onPress={() => void auth.logout()} />}
        />
      </View>
    );
  } else if (docs.status === 'idle' || docs.status === 'loading') {
    body = (
      <View style={styles.padded}>
        <DocumentsScreenSkeleton />
      </View>
    );
  } else if (docs.status === 'error') {
    body = (
      <View style={styles.padded}>
        <DocumentsMessage
          icon="error"
          title="تعذر تحميل المستندات"
          text={docs.error ?? undefined}
          action={<TextAction label="إعادة المحاولة" onPress={() => void refresh()} />}
        />
      </View>
    );
  } else if (!docs.summary || docs.summary.total === 0) {
    body = (
      <FlatList
        data={[]}
        renderItem={() => null}
        contentContainerStyle={[styles.list, { paddingBottom: bottomPadding }]}
        refreshControl={<RefreshControl refreshing={docs.refreshing} onRefresh={() => void refresh('pull')} tintColor={colors.accent} colors={[colors.accent]} />}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <DocumentsEmptyBanner />
            <ReviewActions onReview={() => review()} onRequests={openRequests} />
            <DocumentsEmptyState onAdd={add} />
          </View>
        }
      />
    );
  } else {
    const { summary } = docs;
    const chips = [{ value: null, label: `الكل (${summary.total})` }, ...DOCUMENT_CATEGORIES.map(({ id, label }) => ({ value: id, label: `${label} (${summary.byCategory[id] ?? 0})` }))];
    const listState = docs.switchingFilter ? (docs.error ? 'error' : 'loading') : docs.items.length === 0 ? 'empty' : 'items';
    body = (
      <FlatList
        data={listState === 'items' ? docs.items : []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <DocumentCard document={item} downloading={downloading === item.id} onAction={runAction} onMore={openMenu} onOpenRequest={openRequest} />}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={[styles.list, { paddingBottom: bottomPadding }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={docs.refreshing} onRefresh={() => void refresh('pull')} tintColor={colors.accent} colors={[colors.accent]} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (listState === 'items' && docs.hasMore) void docs.loadMore();
        }}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <DocumentsOverview total={summary.total} totalBytes={summary.totalBytes} />
            <View style={styles.actionsRow}>
              <PillButton label="إضافة مستند جديد" icon="add_circle" onPress={add} />
            </View>
            <ReviewActions onReview={() => review()} onRequests={openRequests} />
            <SearchInput value={docs.searchText} onChangeText={docs.setSearchText} placeholder="ابحث باسم المستند…" accessibilityLabel="ابحث في مستنداتك" maxLength={80} />
            <FilterChips items={chips} value={docs.filter} onChange={docs.setFilter} />
          </View>
        }
        ListEmptyComponent={
          listState === 'loading' ? (
            <DocumentsScreenSkeleton cards={3} withHeader={false} />
          ) : listState === 'error' ? (
            <DocumentsMessage icon="error" title="تعذر تحميل المستندات" text={docs.error ?? undefined} action={<TextAction label="إعادة المحاولة" onPress={() => void refresh()} />} />
          ) : (
            <DocumentsMessage
              icon="folder_open"
              title={docs.search ? 'لا توجد مستندات مطابقة' : 'لا توجد مستندات من هذا النوع'}
              text={docs.search ? 'جرّب اسماً آخر أو امسح البحث.' : 'اختر نوعاً آخر أو أضف مستنداً جديداً.'}
            />
          )
        }
        ListFooterComponent={docs.loadingMore ? <View style={styles.more}><DocumentCardSkeleton /></View> : undefined}
      />
    );
  }

  return (
    <DirectionView direction="rtl" style={styles.root}>
      <StatusBar style="dark" />
      <View style={[styles.top, { paddingTop: insets.top }]}>
        <DocumentsHeader title="مستنداتي" subtitle="احتفظ بمستنداتك وملفاتك في مكان واحد" onBack={back} />
      </View>
      {body}
      <DocumentActionsMenu target={menu} onClose={() => setMenu(null)} onAction={runAction} />
      <RenameDocumentDialog document={renaming} onClose={() => setRenaming(null)} onRename={docs.rename} />
      {notice && <Toast message={notice} onHide={hideNotice} durationMs={5000} />}
    </DirectionView>
  );
}

/** "مراجعة مستنداتك" (new review request) and "طلباتي" (the customer's requests). */
function ReviewActions({ onReview, onRequests }: { onReview: () => void; onRequests: () => void }) {
  return (
    <View style={styles.reviewRow}>
      <OutlinePill label="مراجعة مستنداتك" icon="fact_check" onPress={onReview} />
      <OutlinePill label="طلباتي" icon="assignment" onPress={onRequests} />
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DOCS.page },
  top: { backgroundColor: colors.background, zIndex: 1 },
  padded: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md },
  list: { paddingHorizontal: pageGutter - 4, paddingTop: spacing.md },
  headerBlock: { gap: spacing.md, marginBottom: spacing.md },
  actionsRow: { flexDirection: 'row' },
  reviewRow: { flexDirection: 'row', gap: spacing.xs },
  separator: { height: spacing.sm },
  more: { marginTop: spacing.sm },
});
