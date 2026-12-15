import { useState } from 'react';

export function useAsyncTask<Args extends unknown[]>(task: (...args: Args) => Promise<void>) {
  const [pending, setPending] = useState(false);

  const run = async (...args: Args) => {
    if (pending) return;
    setPending(true);
    try {
      await task(...args);
    } finally {
      setPending(false);
    }
  };

  return [run, pending] as const;
}
