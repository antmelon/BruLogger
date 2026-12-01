import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { confirmChoice } from './dialogs';

// Snap the bag sends the photo to an outside AI (Anthropic's Claude), and App Review guideline
// 5.1.2(i) asks for explicit permission before personal data goes to one. So the iPhone asks once,
// before the first scan, and remembers a yes on the phone. A no only cancels that scan: tapping
// Scan the Bag again asks again. The website states it beside the button instead.

export const SCAN_CONSENT_KEY = 'brulogger.bagScanConsent';

const QUESTION = {
  title: 'Scan the Bag',
  message:
    "Your photo of the bag goes to Anthropic's Claude, an AI, which reads the label to fill in the coffee's details. The photo isn't kept.",
  confirmLabel: 'Continue',
};

/** Whether to go ahead with a bag scan: asks the first time on a phone. */
export async function confirmBagScan(): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  try {
    if ((await AsyncStorage.getItem(SCAN_CONSENT_KEY)) === 'yes') return true;
  } catch {
    // Can't tell whether they agreed before, so ask
  }
  if (!(await confirmChoice(QUESTION))) return false;
  try {
    await AsyncStorage.setItem(SCAN_CONSENT_KEY, 'yes');
  } catch {
    // They agreed to this scan; it'll ask again next time
  }
  return true;
}
