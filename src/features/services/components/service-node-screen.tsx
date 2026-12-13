import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { redirectsApi } from '@/api/pages';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useAuth } from '@/context/auth-context';
import { colors, radius, spacing } from '@/design-system';

import { useServiceTree } from '../catalog-store';
import { servicesNav } from '../navigation';
import { findPathById, getService, getSubService, toIconName, type Service, type SubService } from '../service-catalog';
import { ServiceHero } from './service-hero';
import { serviceImageUri } from './service-visual';
import { CatalogError, CatalogLoading, ServiceNotFound, ServicesScreen } from './services-screen';
import { SubServicesList } from './sub-services-list';

/** Header image of the service screen (heroImageUrl, configured in the Admin Dashboard). */
function HeaderImage({ url }: { url: string }) {
  const uri = serviceImageUri(url);
  if (!uri) return null;
  return <Image source={{ uri }} style={styles.image} contentFit="cover" accessibilityIgnoresInvertColors transition={150} />;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Replaces the current screen by the node at this slug path (no extra entry in the stack). */
function replaceWithPath(path: readonly string[]) {
  const [serviceId, ...rest] = path;
  if (!serviceId) return;
  if (rest.length) router.replace({ pathname: '/services/[serviceId]/[...path]', params: { serviceId, path: rest } });
  else router.replace({ pathname: '/services/[serviceId]', params: { serviceId } });
}

/**
 * An address that matches no current service (its slug, or a parent's, changed since the link
 * was made): the node is found by its stable id when the link carries one (notification links),
 * otherwise the backend resolves the old address (database redirect mapping). The screen is
 * replaced by the node's current address; "not found" only when nothing lives there any more.
 * The backend answers with live addresses only, and one lookup is made per address, so no loop.
 */
function OldServiceAddress({ slugPath, stableId, tree }: { slugPath: readonly string[]; stableId?: string; tree: readonly Service[] }) {
  const key = slugPath.join('/');
  const [missing, setMissing] = useState<string | null>(null);

  useEffect(() => {
    const byId = stableId ? findPathById(tree, stableId) : null;
    if (byId && byId.join('/') !== key) {
      replaceWithPath(byId);
      return undefined;
    }
    let cancelled = false;
    void redirectsApi.resolve(`/services/${key}`).then((result) => {
      if (cancelled) return;
      const parts = result?.kind === 'service' ? result.path.replace(/^\/services\/?/, '').split('/').filter(Boolean) : [];
      if (parts.length && parts.every((part) => SLUG.test(part)) && parts.join('/') !== key) replaceWithPath(parts);
      else setMissing(key);
    });
    return () => {
      cancelled = true;
    };
  }, [key, stableId, tree]);

  if (missing === key) return <ServiceNotFound />;
  return (
    <ServicesScreen title="الخدمات">
      <CatalogLoading layout="detail" />
    </ServicesScreen>
  );
}

/**
 * One node of the backend service tree, addressed by the main service's slug and the slug path
 * below it (empty = the main service).
 *  - With sub-services: the sub-services screen (reference 17).
 *  - Without: the service itself and the way to book it.
 * Content, icons / images and the header image all come from the backend (no SEO data in the app).
 */
export function ServiceNodeScreen({ serviceId, path, stableId }: { serviceId: string; path: readonly string[]; stableId?: string }) {
  const tree = useServiceTree();
  const auth = useAuth();
  if (!tree.data) {
    return (
      <ServicesScreen title="الخدمات">
        {tree.status === 'error' ? <CatalogError message={tree.error} onRetry={tree.retry} /> : <CatalogLoading layout="detail" />}
      </ServicesScreen>
    );
  }

  const service: Service | undefined = getService(tree.data, serviceId);
  const node: SubService | undefined = service ? (path.length ? getSubService(service, path) : service) : undefined;
  if (!service || !node) return <OldServiceAddress slugPath={[serviceId, ...path]} stableId={stableId} tree={tree.data} />;

  if (node.children.length) {
    return (
      <ServicesScreen title="الخدمات الفرعية">
        <HeaderImage url={node.heroImageUrl} />
        <ServiceHero
          badge={service.category || service.title}
          badgeIcon={toIconName(path.length ? service.icon : node.icon)}
          title={node.title}
          subtitle={node.subtitle}
          text={node.intro || node.description}
        />
        <SubServicesList items={node.children} onOpen={(item) => servicesNav.openSubService(service.slug, [...path, item.slug])} />
      </ServicesScreen>
    );
  }

  return (
    <ServicesScreen title={path.length ? service.title : 'الخدمات'}>
      <HeaderImage url={node.heroImageUrl} />
      <ServiceHero
        badge={node.category || service.title}
        badgeIcon={toIconName(node.icon)}
        title={node.title}
        subtitle={node.subtitle}
        text={node.intro || node.description}
      />
      <View style={styles.note}>
        <Icon name="info" size={18} color="accent" />
        <AppText variant="caption" color="textSecondary" style={styles.noteText}>
          الأسئلة الخاصة بهذه الخدمة لتحديد وضع شركتك بدقة قيد التجهيز وستتوفر قريباً. يمكنك التواصل مع مكتب دقة الآن.
        </AppText>
      </View>
      <Button label={node.bookingAction || 'تواصل مع مكتب دقة'} variant="accent" icon="headset_mic" onPress={() => servicesNav.contactOffice({ serviceId: node.id })} />
      {/* Review request for this service (entry B); the booking action above is unchanged. */}
      <Button
        label="أرفق مستنداتك للمراجعة"
        variant="secondary"
        icon="upload_file"
        onPress={() => {
          if (auth.status === 'authenticated') {
            servicesNav.requestReview({ id: node.id, title: node.title });
            return;
          }
          Alert.alert('سجّل الدخول لإرسال مستنداتك', 'مراجعة المستندات متاحة لأصحاب الحسابات، حتى تتابع طلبك وتستلم ردود فريق دقة.', [
            { text: 'إلغاء', style: 'cancel' },
            { text: 'تسجيل الدخول', onPress: () => void auth.logout() },
          ]);
        }}
      />
    </ServicesScreen>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.lg, backgroundColor: colors.surfaceMuted },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.surfaceMuted,
  },
  noteText: { flex: 1, lineHeight: 19 },
});
