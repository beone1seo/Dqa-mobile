import { fetch as expoFetch } from 'expo/fetch';
import { Platform } from 'react-native';

import { API_CONFIG, CLIENT_PLATFORM } from '@/api';
import { notificationsApi } from '@/api/notifications';
import { tokenStorage } from '@/features/auth/token-storage';

/**
 * Real-time inbox events (Server-Sent Events from GET /api/notifications/stream).
 *
 * Native: expo/fetch streams the response body, with the Bearer access token. Web (Expo web): the
 * browser fetch with the HttpOnly session cookies. The server ends the stream when the access token
 * it was opened with expires or the session is revoked; the client renews the session through the
 * API client (refresh-token rotation) and reconnects with backoff. Each (re)connection starts with a
 * `ready` event, on which the inbox is re-fetched, so events missed while offline or in the
 * background are never lost.
 */
type StreamEvent = { name: string; data: unknown };

const MAX_BACKOFF_MS = 30_000;

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

async function readEvents(body: ReadableStream<Uint8Array>, onEvent: (event: StreamEvent) => void): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    let end: number;
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      let name = 'message';
      const data: string[] = [];
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) name = line.slice(6).trim();
        else if (line.startsWith('data:')) data.push(line.slice(5).trimStart());
      }
      if (!data.length) continue;
      try {
        onEvent({ name, data: JSON.parse(data.join('\n')) });
      } catch {
        /* malformed event: ignored */
      }
    }
  }
}

async function openStream(signal: AbortSignal): Promise<Response> {
  const url = `${API_CONFIG.apiUrl}/notifications/stream`;
  const headers: Record<string, string> = { Accept: 'text/event-stream', 'X-DQA-Client': CLIENT_PLATFORM };
  if (Platform.OS === 'web') {
    return globalThis.fetch(url, { headers, credentials: 'include', cache: 'no-store', signal });
  }
  const token = tokenStorage.getAccessToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  return expoFetch(url, { headers, signal }) as unknown as Promise<Response>;
}

/** Keeps a stream open until the returned function is called. */
export function startInboxStream(onEvent: (event: StreamEvent) => void): () => void {
  const stop = new AbortController();
  let failures = 0;

  void (async () => {
    while (!stop.signal.aborted) {
      try {
        const response = await openStream(stop.signal);
        if (response.ok && response.body) {
          failures = 0;
          await readEvents(response.body, onEvent);
        } else {
          failures += 1;
          // Expired access token: any API call refreshes the session (or signs out for good).
          if (response.status === 401) await notificationsApi.unreadCount().catch(() => undefined);
        }
      } catch {
        if (stop.signal.aborted) return;
        failures += 1;
      }
      const delay = failures === 0 ? 500 : Math.min(MAX_BACKOFF_MS, 1000 * 2 ** failures) + Math.random() * 500;
      await sleep(delay, stop.signal);
    }
  })();

  return () => stop.abort();
}
