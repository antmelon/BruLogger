import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { confirmChoice } from '../lib/dialogs';
import { SCAN_CONSENT_KEY, confirmBagScan } from '../lib/scanConsent';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../lib/dialogs', () => ({ confirmChoice: jest.fn() }));

const ask = confirmChoice as jest.MockedFunction<typeof confirmChoice>;

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  setPlatform('ios');
});

describe('confirmBagScan', () => {
  it('asks before the first scan, saying who reads the photo', async () => {
    ask.mockResolvedValue(true);
    await expect(confirmBagScan()).resolves.toBe(true);
    expect(ask).toHaveBeenCalledTimes(1);
    const { title, message, confirmLabel } = ask.mock.calls[0][0];
    expect(title).toBe('Scan the Bag');
    expect(message).toMatch(/Anthropic/);
    expect(message).toMatch(/isn.t kept/);
    expect(confirmLabel).toBe('Continue');
  });

  it("remembers Continue on the phone, so later scans don't ask", async () => {
    ask.mockResolvedValue(true);
    await confirmBagScan();
    expect(await AsyncStorage.getItem(SCAN_CONSENT_KEY)).toBe('yes');
    ask.mockClear();
    await expect(confirmBagScan()).resolves.toBe(true);
    expect(ask).not.toHaveBeenCalled();
  });

  it('cancels this scan on Cancel and asks again next time', async () => {
    ask.mockResolvedValue(false);
    await expect(confirmBagScan()).resolves.toBe(false);
    expect(await AsyncStorage.getItem(SCAN_CONSENT_KEY)).toBeNull();
    await confirmBagScan();
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it('still asks, and still scans on Continue, when the phone storage fails', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk'));
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    ask.mockResolvedValue(true);
    await expect(confirmBagScan()).resolves.toBe(true);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("doesn't ask on the website, which says who reads the photo beside the button", async () => {
    setPlatform('web');
    await expect(confirmBagScan()).resolves.toBe(true);
    expect(ask).not.toHaveBeenCalled();
  });
});
