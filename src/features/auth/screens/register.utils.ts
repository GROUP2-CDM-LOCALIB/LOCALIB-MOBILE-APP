import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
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

// Pick an OVRF image only; documents such as PDFs are not accepted.
export async function pickOvrfImage(): Promise<SelectedFile | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.8,
  });

  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  const fileType = asset.mimeType?.toLowerCase();
  if (fileType && !fileType.startsWith('image/')) {
    throw new Error('Please choose an image file for the OVRF upload.');
  }

  const extension = asset.fileName
    ?.match(/\.([a-z0-9]+)$/i)?.[1]
    ?.toLowerCase();
  if (
    !fileType &&
    extension &&
    ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'rtf'].includes(
      extension
    )
  ) {
    throw new Error('Please choose an image file for the OVRF upload.');
  }

  const inferredType =
    extension === 'png'
      ? 'image/png'
      : extension === 'webp'
        ? 'image/webp'
        : extension === 'heic' || extension === 'heif'
          ? `image/${extension}`
          : extension === 'gif'
            ? 'image/gif'
            : 'image/jpeg';
  const resolvedType = fileType || inferredType;
  const fileName =
    asset.fileName || `ovrf_image.${resolvedType.split('/')[1]}`;
  const safeUri = await ensureReadableFileUri(asset.uri, fileName);

  return {
    uri: safeUri,
    name: fileName,
    type: resolvedType,
  };
}
