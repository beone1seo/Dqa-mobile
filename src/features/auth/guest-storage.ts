import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Remembers that the user chose "continue as guest". This is only a UI preference (no account,
 * no token, no permissions): protected APIs still answer 401 for guests.
 */
const GUEST_KEY = 'dqa.session.guest.v1';

export async function readGuestMode(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(GUEST_KEY)) === 'true';
  } catch {
    return false;
  }
}

export async function writeGuestMode(enabled: boolean): Promise<void> {
  try {
    if (enabled) await AsyncStorage.setItem(GUEST_KEY, 'true');
    else await AsyncStorage.removeItem(GUEST_KEY);
  } catch {
    /* non-fatal */
  }
}
