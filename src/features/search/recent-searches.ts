import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

/** Last searches of this device (a UI convenience, never sent anywhere). */
const KEY = 'dqa.search.recent.v1';
const MAX = 6;

async function read(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

async function write(items: string[]): Promise<void> {
  try {
    if (items.length) await AsyncStorage.setItem(KEY, JSON.stringify(items));
    else await AsyncStorage.removeItem(KEY);
  } catch {
    /* non-fatal */
  }
}

/** Recent searches: newest first, no duplicates, at most six. */
export function useRecentSearches() {
  const [items, setItems] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    void read().then((saved) => alive && setItems(saved));
    return () => {
      alive = false;
    };
  }, []);

  const update = useCallback((next: (current: string[]) => string[]) => {
    setItems((current) => {
      const value = next(current);
      void write(value);
      return value;
    });
  }, []);

  const add = useCallback(
    (query: string) => {
      const value = query.trim();
      if (value.length < 2) return;
      update((current) => [value, ...current.filter((item) => item !== value)].slice(0, MAX));
    },
    [update],
  );
  const remove = useCallback((query: string) => update((current) => current.filter((item) => item !== query)), [update]);
  const clear = useCallback(() => update(() => []), [update]);

  return { items, add, remove, clear };
}
