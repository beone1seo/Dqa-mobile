import { useEffect } from 'react';

import { servicesNav } from '@/features/services/navigation';

import { takeReturnPath } from './draft';

/** After signing in to book: reopens the service whose questions were answered (see draft.ts). */
export function useReturnToService(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return undefined;
    // Once the signed-in screens are mounted.
    const timer = setTimeout(() => {
      const path = takeReturnPath();
      if (path) servicesNav.openPath(path);
    }, 0);
    return () => clearTimeout(timer);
  }, [enabled]);
}
