import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const WATERING_HOUR_LOCAL = 9; // 9:00 AM hora local del dispositivo
const ANDROID_CHANNEL_ID = 'watering-reminders';

let isHandlerConfigured = false;

/**
 * Configura cómo se muestran las notificaciones cuando la app está abierta (foreground).
 * Por defecto iOS silencia alertas en foreground; aquí activamos banner y sonido.
 */
export function configureNotificationHandler(): void {
  if (isHandlerConfigured || Platform.OS === 'web') return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  isHandlerConfigured = true;
}

/**
 * Verifica y solicita permiso de notificaciones locales al usuario.
 * En Android también creamos el canal obligatorio para mostrar alertas.
 */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Recordatorios de riego',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

/**
 * Cancela un recordatorio pendiente por su ID.
 * Es clave para evitar alertas duplicadas cuando el usuario riega, edita o elimina.
 */
export async function cancelWateringReminder(notificationId: string | null): Promise<void> {
  if (!notificationId || Platform.OS === 'web') return;

  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Si la notificación ya había expirado o se borró, no rompemos el flujo principal.
  }
}

/**
 * Programa una notificación local a las 9:00 AM del día `nextWateringIso`.
 * Antes de crear la nueva, cancela `previousNotificationId` para nunca duplicar alertas.
 */
export async function scheduleWateringReminder(options: {
  plantId: string;
  plantName: string;
  nextWateringIso: string;
  previousNotificationId: string | null;
}): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  await cancelWateringReminder(options.previousNotificationId);

  const granted = await ensureNotificationPermission();
  if (!granted) return null;

  const triggerDate = new Date(options.nextWateringIso);
  triggerDate.setHours(WATERING_HOUR_LOCAL, 0, 0, 0);

  // Si la fecha calculada ya quedó en el pasado (ej. pruebas locales), no programamos atrás.
  if (triggerDate.getTime() <= Date.now()) {
    return null;
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Hora de regar: ${options.plantName}`,
      body: 'Revisa la humedad del sustrato antes de regar para evitar excesos.',
      data: { plantId: options.plantId, type: 'watering_reminder' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
      ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
  });
}

/**
 * Programa una notificación local de prueba en 5 segundos para QA en dispositivo real.
 */
export async function scheduleTestNotification(
  plantName?: string
): Promise<'scheduled' | 'permission_denied' | 'unsupported'> {
  if (Platform.OS === 'web') return 'unsupported';

  const granted = await ensureNotificationPermission();
  if (!granted) return 'permission_denied';

  await Notifications.scheduleNotificationAsync({
    content: {
      title: plantName ? `Prueba de riego: ${plantName}` : 'Recordatorio PlantCare',
      body: 'Así te avisaré cuando a una de tus plantas le toque riego.',
      data: { type: 'watering_test' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
  });

  return 'scheduled';
}
