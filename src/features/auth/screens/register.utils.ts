import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { SelectedFile } from '../../main/api';

// Ensures every picked file has a readable file:// path inside Expo Go
export async function ensureReadableFileUri(
  uri: string,
  fallbackName: string
): Promise<string> {
  if (uri.startsWith('file://')) {
    return uri;
  }

  const safeName = fallbackName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const destUri = `${FileSystem.cacheDirectory}${Date.now()}_${safeName}`;

  await FileSystem.copyAsync({
    from: uri,
    to: destUri,
  });

  return destUri;
}

// Pick image from gallery (Student ID)
export async function pickStudentIdImage(): Promise<SelectedFile | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
  });

  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  const fileName = asset.fileName || 'student_id.jpg';
  const safeUri = await ensureReadableFileUri(asset.uri, fileName);

  return {
    uri: safeUri,
    name: fileName,
    type: asset.mimeType || 'image/jpeg',
  };
}

// Snap selfie with camera (Selfie with Student ID)
export async function snapSelfieWithId(): Promise<SelectedFile | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    Alert.alert(
      'Camera Permission',
      'Please allow camera access to take a selfie with your ID.'
    );
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    cameraType: ImagePicker.CameraType.front,
    quality: 0.8,
  });

  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  const fileName = asset.fileName || 'selfie_id.jpg';
  const safeUri = await ensureReadableFileUri(asset.uri, fileName);

  return {
    uri: safeUri,
    name: fileName,
    type: asset.mimeType || 'image/jpeg',
  };
}

// Pick OVRF image or PDF
export async function pickOvrfDocument(): Promise<SelectedFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['image/*', 'application/pdf'],
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  const fileName = asset.name || 'ovrf_document.pdf';
  const safeUri = await ensureReadableFileUri(asset.uri, fileName);

  return {
    uri: safeUri,
    name: fileName,
    type: asset.mimeType || 'application/pdf',
  };
}