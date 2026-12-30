import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { APP_CONFIG } from '@/constants/config';

export type PickedImageResult =
  | { status: 'success'; uri: string; width: number; height: number }
  | { status: 'canceled' }
  | { status: 'permission_denied'; message: string };

/**
 * Redimensiona y comprime una foto usando la API moderna de expo-image-manipulator (SDK 58).
 *
 * ¿Por qué comprimir antes de subir o enviar a la IA?
 * Una foto de iPhone suele pesar 3-6 MB. Reducirla a 1024px y calidad 0.75 baja
 * el peso a ~150-300 KB: ahorra datos móviles, memoria, latencia y costos de API.
 */
async function compressImage(uri: string): Promise<{ uri: string; width: number; height: number }> {
  const context = ImageManipulator.manipulate(uri);
  context.resize({ width: APP_CONFIG.IMAGE_MAX_WIDTH });
  const imageRef = await context.renderAsync();
  const saved = await imageRef.saveAsync({
    compress: APP_CONFIG.IMAGE_COMPRESS_QUALITY,
    format: SaveFormat.JPEG,
  });

  return {
    uri: saved.uri,
    width: saved.width,
    height: saved.height,
  };
}

/**
 * Pide permiso de cámara y abre la cámara nativa del dispositivo.
 */
export async function takePlantPhoto(): Promise<PickedImageResult> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();

  if (!permission.granted) {
    return {
      status: 'permission_denied',
      message:
        'Necesitamos permiso de cámara para tomar la foto de tu planta. Puedes activarlo en Ajustes.',
    };
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 1,
  });

  if (result.canceled || !result.assets[0]) {
    return { status: 'canceled' };
  }

  const compressed = await compressImage(result.assets[0].uri);
  return { status: 'success', ...compressed };
}

/**
 * Pide permiso de galería y permite elegir una foto existente.
 */
export async function pickPlantPhotoFromLibrary(): Promise<PickedImageResult> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    return {
      status: 'permission_denied',
      message:
        'Necesitamos permiso para acceder a tus fotos. Puedes activarlo en Ajustes.',
    };
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 1,
  });

  if (result.canceled || !result.assets[0]) {
    return { status: 'canceled' };
  }

  const compressed = await compressImage(result.assets[0].uri);
  return { status: 'success', ...compressed };
}
