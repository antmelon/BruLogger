import { ActionSheetIOS, Alert, AlertButton, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { pickPhoto } from '../lib/photoPicker';

jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));

const picker = ImagePicker as jest.Mocked<typeof ImagePicker>;
const ASSET = { uri: 'file:///photo.jpg', width: 4000, height: 3000 } as ImagePicker.ImagePickerAsset;
const PICKED = { canceled: false, assets: [ASSET] } as ImagePicker.ImagePickerResult;
const CANCELED = { canceled: true, assets: null } as ImagePicker.ImagePickerResult;

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
}

/** Answers the iOS action sheet with a button: 0 Cancel, 1 Take Photo, 2 Choose from Library. */
function answerSheet(button: number) {
  jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation((options, callback) => {
    expect(options.options).toEqual(['Cancel', 'Take Photo', 'Choose from Library']);
    callback(button);
  });
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  picker.launchCameraAsync.mockResolvedValue(PICKED);
  picker.launchImageLibraryAsync.mockResolvedValue(PICKED);
  picker.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' } as ImagePicker.CameraPermissionResponse);
});

afterEach(() => {
  jest.restoreAllMocks();
  setPlatform('ios');
});

describe('pickPhoto on iPhone', () => {
  it('takes a photo with the camera', async () => {
    answerSheet(1);
    await expect(pickPhoto()).resolves.toBe(ASSET);
    expect(picker.launchCameraAsync).toHaveBeenCalledWith({ mediaTypes: ['images'], quality: 1 });
    expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it('chooses one from the library', async () => {
    answerSheet(2);
    await expect(pickPhoto()).resolves.toBe(ASSET);
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith({ mediaTypes: ['images'], quality: 1 });
  });

  it('crops to 4:3 when asked', async () => {
    answerSheet(2);
    await pickPhoto({ crop: true });
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith({
      mediaTypes: ['images'], quality: 1, allowsEditing: true, aspect: [4, 3],
    });
  });

  it('picks nothing on Cancel', async () => {
    answerSheet(0);
    await expect(pickPhoto()).resolves.toBeNull();
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
    expect(picker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it('picks nothing when the camera or library is closed without a photo', async () => {
    answerSheet(1);
    picker.launchCameraAsync.mockResolvedValue(CANCELED);
    await expect(pickPhoto()).resolves.toBeNull();
  });

  it('says why when camera access is refused', async () => {
    answerSheet(1);
    picker.requestCameraPermissionsAsync.mockResolvedValue({ status: 'denied' } as ImagePicker.CameraPermissionResponse);
    await expect(pickPhoto()).resolves.toBeNull();
    expect(picker.launchCameraAsync).not.toHaveBeenCalled();
    expect(Alert.alert).toHaveBeenCalledWith('Permission needed', 'Camera access is required to take a photo.');
  });
});

describe('pickPhoto on Android', () => {
  it('asks camera or library in an alert', async () => {
    setPlatform('android');
    const picked = pickPhoto();
    const buttons: AlertButton[] = (Alert.alert as jest.Mock).mock.calls[0][2];
    expect(buttons.map((b) => b.text)).toEqual(['Cancel', 'Camera', 'Photo Library']);
    buttons[2].onPress!();
    await expect(picked).resolves.toBe(ASSET);
    expect(picker.launchImageLibraryAsync).toHaveBeenCalled();
  });
});

describe('pickPhoto on the web', () => {
  it("opens the browser's file picker straight away, which offers the camera on phones", async () => {
    setPlatform('web');
    const sheet = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions');
    await expect(pickPhoto()).resolves.toBe(ASSET);
    expect(picker.launchImageLibraryAsync).toHaveBeenCalled();
    expect(sheet).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
  });
});
