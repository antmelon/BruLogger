import { Alert, AlertButton, Platform } from 'react-native';
import { confirmChoice, confirmDestructive, showMessage } from '../lib/dialogs';

const DELETE = { title: 'Delete Brew', message: 'Delete this brew?', confirmLabel: 'Delete' };
const SCAN = { title: 'Scan the Bag', message: 'Send the photo?', confirmLabel: 'Continue' };

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

/** The buttons of the last native alert. */
function alertButtons(): AlertButton[] {
  const calls = (Alert.alert as jest.Mock).mock.calls;
  return calls[calls.length - 1][2];
}

beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  window.alert = jest.fn();
  window.confirm = jest.fn();
});

afterEach(() => {
  jest.restoreAllMocks();
  setPlatform('ios');
});

describe('showMessage', () => {
  it('shows a native alert with the title', () => {
    showMessage('Delete failed', 'Please try again.');
    expect(Alert.alert).toHaveBeenCalledWith('Delete failed', 'Please try again.');
  });

  it('uses the browser alert on the web, where Alert.alert does nothing', () => {
    setPlatform('web');
    showMessage('Delete failed', 'Please try again.');
    expect(window.alert).toHaveBeenCalledWith('Please try again.');
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});

describe('confirmDestructive', () => {
  it('resolves true when the destructive button is pressed', async () => {
    const answer = confirmDestructive(DELETE);
    const [cancel, confirm] = alertButtons();
    expect(cancel).toMatchObject({ text: 'Cancel', style: 'cancel' });
    expect(confirm).toMatchObject({ text: 'Delete', style: 'destructive' });
    confirm.onPress!();
    await expect(answer).resolves.toBe(true);
  });

  it('resolves false on Cancel', async () => {
    const answer = confirmDestructive(DELETE);
    alertButtons()[0].onPress!();
    await expect(answer).resolves.toBe(false);
  });

  it('resolves false when an Android alert is dismissed by tapping outside it', async () => {
    const answer = confirmDestructive(DELETE);
    const options = (Alert.alert as jest.Mock).mock.calls[0][3];
    options.onDismiss();
    await expect(answer).resolves.toBe(false);
  });

  it('asks with the browser confirm on the web, title first', async () => {
    setPlatform('web');
    (window.confirm as jest.Mock).mockReturnValue(true);
    await expect(confirmDestructive(DELETE)).resolves.toBe(true);
    expect(window.confirm).toHaveBeenCalledWith('Delete Brew\n\nDelete this brew?');

    (window.confirm as jest.Mock).mockReturnValue(false);
    await expect(confirmDestructive(DELETE)).resolves.toBe(false);
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});

describe('confirmChoice', () => {
  it('resolves true when the confirm button, a plain one, is pressed', async () => {
    const answer = confirmChoice(SCAN);
    const [cancel, confirm] = alertButtons();
    expect(cancel).toMatchObject({ text: 'Cancel', style: 'cancel' });
    expect(confirm).toMatchObject({ text: 'Continue', style: 'default' });
    confirm.onPress!();
    await expect(answer).resolves.toBe(true);
  });

  it('resolves false on Cancel or when dismissed', async () => {
    const cancelled = confirmChoice(SCAN);
    alertButtons()[0].onPress!();
    await expect(cancelled).resolves.toBe(false);

    const dismissed = confirmChoice(SCAN);
    const calls = (Alert.alert as jest.Mock).mock.calls;
    calls[calls.length - 1][3].onDismiss();
    await expect(dismissed).resolves.toBe(false);
  });

  it('asks with the browser confirm on the web', async () => {
    setPlatform('web');
    (window.confirm as jest.Mock).mockReturnValue(true);
    await expect(confirmChoice(SCAN)).resolves.toBe(true);
    expect(window.confirm).toHaveBeenCalledWith('Scan the Bag\n\nSend the photo?');
  });
});
