import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Local push settings (no personal data):
 *  - installation id: random id of this app install, so a rotated token replaces the old one,
 *  - preference: 'enabled' (the user tapped "Enable") | 'disabled' (turned off in the notification
 *    settings) | 'dismissed' ("Not now").
 *    null means the intro has never been answered, the only state in which it is shown.
 */
const INSTALLATION_KEY = 'dqa.push.installation.v1';
const PREFERENCE_KEY = 'dqa.push.preference.v1';
/** Set once the automatic Home permission request has been made on this installation. */
const AUTO_REQUEST_KEY = 'dqa.push.auto-request.v1';

export type PushPreference = 'enabled' | 'disabled' | 'dismissed';

function randomId(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length: 32 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
}

export async function readInstallationId(): Promise<string> {
  try {
    const stored = await AsyncStorage.getItem(INSTALLATION_KEY);
    if (stored && /^[A-Za-z0-9_-]{16,64}$/.test(stored)) return stored;
    const id = randomId();
    await AsyncStorage.setItem(INSTALLATION_KEY, id);
    return id;
  } catch {
    return randomId();
  }
}

export async function readPushPreference(): Promise<PushPreference | null> {
  try {
    const value = await AsyncStorage.getItem(PREFERENCE_KEY);
    return value === 'enabled' || value === 'disabled' || value === 'dismissed' ? value : null;
  } catch {
    return null;
  }
}

export async function writePushPreference(value: PushPreference): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFERENCE_KEY, value);
  } catch {
    /* non-fatal: the intro may be shown once more */
  }
}

/** True once the OS permission dialog was requested automatically on Home (once per installation). */
export async function readAutoRequestDone(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(AUTO_REQUEST_KEY)) === 'done';
  } catch {
    return false;
  }
}

export async function writeAutoRequestDone(): Promise<void> {
  try {
    await AsyncStorage.setItem(AUTO_REQUEST_KEY, 'done');
  } catch {
    /* non-fatal: the in-memory guard still prevents a second request in this run */
  }
}
