import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Linking } from 'react-native';

import { useAuth } from '@/context/auth-context';
import { useInbox } from '@/context/inbox-context';
import { useServiceTree } from '@/features/services/catalog-store';
import { normalizeArabic as normalize } from '@/features/services/search';
import { serviceImageUri, usesServiceImage } from '@/features/services/components/service-visual';
import { toIconName } from '@/features/services/service-catalog';

import type { HomeService } from '../home-content';

/** Service cards shown in Home's "خدماتنا" grid (two rows of two). */
const HOME_SERVICES_LIMIT = 4;

/** The side menu's closing animation (side-drawer.tsx, 240 ms) plus a margin. */
const MENU_CLOSE_MS = 320;

export const WELCOME_TOAST = 'أهلاً بيك في DQA! تم إنشاء حسابك بنجاح 🎉';

/**
 * Home screen state and actions. The screen component only renders; everything it needs
 * (greeting from the real session, search, menu, session actions) comes from here.
 */
export function useHome() {
  const { status, user, logout, welcomePending, consumeWelcome } = useAuth();
  const inbox = useInbox();
  const isGuest = status !== 'authenticated';

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  // "خدماتنا": main services marked "show on Home" in the Admin Dashboard, in their configured order.
  const serviceTree = useServiceTree();
  const homeServices = useMemo<readonly HomeService[]>(
    () =>
      (serviceTree.data ?? [])
        .filter((service) => service.showOnHome)
        .map((service) => ({
          id: service.slug,
          title: service.title,
          icon: toIconName(service.icon),
          imageUri: usesServiceImage(service) ? serviceImageUri(service.imageUrl) : null,
          keywords: `${service.category} ${service.subtitle} ${service.description} ${service.keywords}`,
        })),
    [serviceTree.data],
  );
  const services = useMemo(() => {
    const q = normalize(deferredQuery);
    // Home previews the first HOME_SERVICES_LIMIT (configured order); "عرض جميع الخدمات" lists them
    // all, and a search still looks through every Home service.
    if (!q) return homeServices.slice(0, HOME_SERVICES_LIMIT);
    return homeServices.filter((service) => normalize(`${service.title} ${service.keywords}`).includes(q));
  }, [deferredQuery, homeServices]);
  const servicesState = serviceTree.data ? ('success' as const) : serviceTree.status;

  const [menuOpen, setMenuOpen] = useState(false);
  const openMenu = useCallback(() => setMenuOpen(true), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const openNotifications = useCallback(() => setNotificationsOpen(true), []);
  const closeNotifications = useCallback(() => setNotificationsOpen(false), []);

  /** One-shot welcome after registration (cleared when the toast hides). */
  const welcome = welcomePending && !isGuest ? WELCOME_TOAST : null;

  const greeting = isGuest ? 'مرحباً بك في دقة' : `مرحباً، ${user?.firstName ?? ''}`.trim();

  /** "حذف الحساب" (customers only: admin accounts are managed on the server). */
  const canDeleteAccount = !isGuest && user?.role !== 'admin';
  const openDeleteAccount = useCallback(() => router.push('/profile/delete-account'), []);

  const openUrl = useCallback((url: string) => {
    void Linking.openURL(url).catch(() => undefined);
  }, []);

  /**
   * Guests leave guest mode to reach Login / Register (the root navigator then shows the auth
   * screens); signed-in users confirm first (LogoutDialog), once the side menu has closed: two
   * native modals cannot be swapped in the same frame on iOS.
   */
  const [logoutOpen, setLogoutOpen] = useState(false);
  const closeLogout = useCallback(() => setLogoutOpen(false), []);
  const leaveSession = useCallback(() => {
    setMenuOpen(false);
    if (isGuest) void logout();
    else setTimeout(() => setLogoutOpen(true), MENU_CLOSE_MS);
  }, [isGuest, logout]);

  return {
    isGuest,
    unreadCount: inbox.available ? inbox.unreadCount : 0,
    notificationsOpen,
    openNotifications,
    closeNotifications,
    welcome,
    hideWelcome: consumeWelcome,
    greeting,
    query,
    setQuery,
    services,
    servicesState,
    retryServices: serviceTree.retry,
    menuOpen,
    openMenu,
    closeMenu,
    leaveSession,
    logoutOpen,
    closeLogout,
    canDeleteAccount,
    openDeleteAccount,
    openUrl,
  };
}
