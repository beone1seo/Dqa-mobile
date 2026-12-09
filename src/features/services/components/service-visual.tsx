import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';

import { API_CONFIG } from '@/api';
import { Icon } from '@/components/ui/icon';
import type { ColorToken } from '@/design-system';

import { toIconName, type ServiceNode } from '../service-catalog';

/** Backend images: absolute https URLs as-is, `/uploads/...` paths served by the API host. */
export function serviceImageUri(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^https:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `${API_CONFIG.baseUrl}${url}`;
  return null;
}

/** True when the service is pictured by its image (configured in the Admin Dashboard and set). */
export function usesServiceImage(node: Pick<ServiceNode, 'visualType' | 'imageUrl'>): boolean {
  return node.visualType === 'image' && serviceImageUri(node.imageUrl) !== null;
}

type ServiceVisualProps = {
  node: Pick<ServiceNode, 'visualType' | 'imageUrl' | 'icon'>;
  /** Icon size; an image fills its container instead. */
  size: number;
  color?: ColorToken;
};

/** A service's picture on cards: its image when chosen in the Dashboard, otherwise its icon. */
export function ServiceVisual({ node, size, color = 'accent' }: ServiceVisualProps) {
  const uri = node.visualType === 'image' ? serviceImageUri(node.imageUrl) : null;
  if (uri) {
    return <Image source={{ uri }} style={styles.image} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />;
  }
  return <Icon name={toIconName(node.icon)} size={size} color={color} />;
}

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%' },
});
