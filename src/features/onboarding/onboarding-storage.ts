import AsyncStorage from '@react-native-async-storage/async-storage';

const ONBOARDING_COMPLETED_KEY = 'dqa.onboarding.completed.v1';

/** Reads whether the user has finished (or skipped) onboarding. Failures are treated as "not completed". */
export async function readOnboardingCompleted(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_COMPLETED_KEY)) === 'true';
  } catch {
    return false;
  }
}

export async function writeOnboardingCompleted(): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_COMPLETED_KEY, 'true');
  } catch (error) {
    // Non-fatal: the user simply sees onboarding again next launch.
    if (__DEV__) console.warn('[onboarding] Failed to persist completion', error);
  }
}
