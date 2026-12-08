import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Alert, Linking } from 'react-native';

import { useAuth } from '@/context/auth-context';
import { useInbox } from '@/context/inbox-context';

import { COMING_SOON, HOME_SERVICES } from '../home-content';

export const WELCOME_TOAST = 'أهلاً بيك في DQA! تم إنشاء حسابك بنجاح 🎉';

/** Arabic-insensitive normalisation for the local service search (alef/ya/ta marbuta forms, diacritics). */
function normalize(text: string): string {
  return text
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
    .toLowerCase();
}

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
  const services = useMemo(() => {
    const q = normalize(deferredQuery);
    if (!q) return HOME_SERVICES;
    return HOME_SERVICES.filter((service) => normalize(`${service.title} ${service.keywords}`).includes(q));
  }, [deferredQuery]);

  const [menuOpen, setMenuOpen] = useState(false);
  const openMenu = useCallback(() => setMenuOpen(true), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const openNotifications = useCallback(() => setNotificationsOpen(true), []);
  const closeNotifications = useCallback(() => setNotificationsOpen(false), []);

  /** One-shot welcome after registration (cleared when the toast hides). */
  const welcome = welcomePending && !isGuest ? WELCOME_TOAST : null;

  const greeting = isGuest ? 'مرحباً بك في دقة' : `مرحباً، ${user?.firstName ?? ''}`.trim();

  /** Actions whose destination screens are not built yet. */
  const showComingSoon = useCallback(() => Alert.alert(COMING_SOON.title, COMING_SOON.message), []);

  const openUrl = useCallback((url: string) => {
    void Linking.openURL(url).catch(() => undefined);
  }, []);

  /**
   * Guests leave guest mode to reach Login / Register (the root navigator then shows the auth
   * screens); signed-in users sign out. Both reuse the existing auth logout.
   */
  const leaveSession = useCallback(() => {
    setMenuOpen(false);
    void logout();
  }, [logout]);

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
    menuOpen,
    openMenu,
    closeMenu,
    leaveSession,
    showComingSoon,
    openUrl,
  };
}
