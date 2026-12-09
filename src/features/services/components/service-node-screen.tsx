import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { API_CONFIG } from '@/api';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { colors, radius, spacing } from '@/design-system';

import { useServiceTree } from '../catalog-store';
import { servicesNav } from '../navigation';
import { getService, getSubService, SUB_SERVICES_INTRO, toIconName, type Service, type SubService } from '../service-catalog';
import { ServiceHero } from './service-hero';
import { CatalogError, CatalogLoading, ServiceNotFound, ServicesScreen } from './services-screen';
import { SubServicesList } from './sub-services-list';

/** Backend `/uploads/...` paths are served by the API host. */
function imageSource(url: string): string | null {
  if (!url) return null;
  if (/^https:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `${API_CONFIG.baseUrl}${url}`;
  return null;
}

function ServiceImage({ url }: { url: string }) {
  const uri = imageSource(url);
  if (!uri) return null;
  return <Image source={{ uri }} style={styles.image} contentFit="cover" accessibilityIgnoresInvertColors transition={150} />;
}

/**
 * One node of the backend service tree, addressed by the main service's slug and the slug path
 * below it (empty = the main service).
 *  - With sub-services: the sub-services screen (reference 17).
 *  - Without: the service itself and the way to book it.
 */
export function ServiceNodeScreen({ serviceId, path }: { serviceId: string; path: readonly string[] }) {
  const tree = useServiceTree();
  if (!tree.data) {
    return (
      <ServicesScreen title="الخدمات">
        {tree.status === 'error' ? <CatalogError message={tree.error} onRetry={tree.retry} /> : <CatalogLoading />}
      </ServicesScreen>
    );
  }

  const service: Service | undefined = getService(tree.data, serviceId);
  const node: SubService | undefined = service ? (path.length ? getSubService(service, path) : service) : undefined;
  if (!service || !node) return <ServiceNotFound />;

  if (node.children.length) {
    return (
      <ServicesScreen title="الخدمات الفرعية">
        <ServiceHero
          badge={service.category || service.title}
          badgeIcon={toIconName(path.length ? service.icon : node.icon)}
          title={node.title}
          text={node.intro || (path.length ? node.description : '') || SUB_SERVICES_INTRO}
        />
        <ServiceImage url={node.imageUrl} />
        <SubServicesList items={node.children} onOpen={(item) => servicesNav.openSubService(service.slug, [...path, item.slug])} />
      </ServicesScreen>
    );
  }

  return (
    <ServicesScreen title={path.length ? service.title : 'الخدمات'}>
      <ServiceHero
        badge={node.category || service.title}
        badgeIcon={toIconName(node.icon)}
        title={node.title}
        text={node.intro || node.description || SUB_SERVICES_INTRO}
      />
      <ServiceImage url={node.imageUrl} />
      <View style={styles.note}>
        <Icon name="info" size={18} color="accent" />
        <AppText variant="caption" color="textSecondary" style={styles.noteText}>
          الأسئلة الخاصة بهذه الخدمة لتحديد وضع شركتك بدقة قيد التجهيز وستتوفر قريباً. يمكنك التواصل مع مكتب دقة الآن.
        </AppText>
      </View>
      <Button label={node.bookingAction || 'تواصل مع مكتب دقة'} variant="accent" icon="headset_mic" onPress={servicesNav.contactOffice} />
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
