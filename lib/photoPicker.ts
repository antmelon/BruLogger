import { ActionSheetIOS, Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { showMessage } from './dialogs';

// Picking a photo on every platform: iPhone asks camera or library in an action sheet, Android in
// an alert, and the web opens the browser's file picker straight away (Alert.alert does nothing
// there, and on a phone the file picker already offers the camera).

type Source = 'camera' | 'library';

function chooseSource(): Promise<Source | null> {
  if (Platform.OS === 'web') return Promise.resolve('library');
  return new Promise((resolve) => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancel', 'Take Photo', 'Choose from Library'], cancelButtonIndex: 0 },
        (button) => resolve(button === 1 ? 'camera' : button === 2 ? 'library' : null),
      );
    } else {
      Alert.alert('Add Photo', 'Choose source', [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
        { text: 'Camera', onPress: () => resolve('camera') },
        { text: 'Photo Library', onPress: () => resolve('library') },
      ]);
    }
  });
}

/**
 * Asks for a photo from the camera or the library. Resolves null if the user cancels or refuses
 * camera access. `crop` lets them crop it to 4:3 first. The photo is full size: shrink it with
 * prepareForUpload (lib/photos.ts) before sending it anywhere.
 */
export async function pickPhoto({ crop = false } = {}): Promise<ImagePicker.ImagePickerAsset | null> {
  const source = await chooseSource();
  if (!source) return null;
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 1,
    ...(crop ? { allowsEditing: true, aspect: [4, 3] as [number, number] } : {}),
  };
  if (source === 'camera') {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showMessage('Permission needed', 'Camera access is required to take a photo.');
      return null;
    }
  }
  const result = source === 'camera'
    ? await ImagePicker.launchCameraAsync(options)
    : await ImagePicker.launchImageLibraryAsync(options);
  return result.canceled ? null : result.assets[0] ?? null;
}
