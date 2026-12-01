import AsyncStorage from '@react-native-async-storage/async-storage';
import { PermissionStatus } from 'expo';
import { Camera } from 'expo-camera';
import * as Location from 'expo-location';
import {
  AndroidImportance,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type NotificationPermissionsStatus,
} from 'expo-notifications';
import { Linking, Platform } from 'react-native';
import { isDeviceFeatureEnabled } from './device-preferences';
import i18n from './i18n';

export const SYSTEM_PERMISSIONS = ['notifications', 'camera', 'microphone', 'location'] as const;
export type SystemPermission = (typeof SYSTEM_PERMISSIONS)[number];
export type DevicePermission = {
  granted: boolean;
  canAskAgain: boolean;
};

const devicePermissions = {
  notifications: { get: getNotificationPermission, request: requestNotificationPermission },
  camera: { get: Camera.getCameraPermissionsAsync, request: Camera.requestCameraPermissionsAsync },
  microphone: {
    get: Camera.getMicrophonePermissionsAsync,
    request: Camera.requestMicrophonePermissionsAsync,
  },
  location: {
    get: Location.getForegroundPermissionsAsync,
    request: Location.requestForegroundPermissionsAsync,
  },
};

const ANDROID_NOTIFICATION_REQUESTED_KEY = 'appAndroidNotificationPermissionRequested';
let notificationPermissionRequest: Promise<DevicePermission> | undefined;

export async function getDevicePermission(kind: SystemPermission): Promise<DevicePermission> {
  return devicePermissions[kind].get();
}

function normalizeNotificationPermission(permission: NotificationPermissionsStatus) {
  const status = permission.ios?.status;
  if (status === undefined) return permission;

  return {
    ...permission,
    granted:
      status === IosAuthorizationStatus.AUTHORIZED ||
      status === IosAuthorizationStatus.PROVISIONAL ||
      status === IosAuthorizationStatus.EPHEMERAL,
  };
}

export async function getNotificationPermission() {
  const current = normalizeNotificationPermission(await getPermissionsAsync());
  if (Platform.OS !== 'android' || current.granted || !current.canAskAgain) return current;

  // Expo reports denied on Android 13+ even before the first permission request.
  const requested = await AsyncStorage.getItem(ANDROID_NOTIFICATION_REQUESTED_KEY).catch(
    () => undefined,
  );
  return {
    ...current,
    status: requested === null ? PermissionStatus.UNDETERMINED : PermissionStatus.DENIED,
  };
}

export function requestNotificationPermission() {
  notificationPermissionRequest ??= (async () => {
    await ensureNotificationChannel();
    const permission = await requestPermissionsAsync();
    if (Platform.OS === 'android') {
      await AsyncStorage.setItem(ANDROID_NOTIFICATION_REQUESTED_KEY, 'true').catch(() => {});
    }
    return normalizeNotificationPermission(permission);
  })().finally(() => {
    notificationPermissionRequest = undefined;
  });
  return notificationPermissionRequest;
}

/** Invoke only after a user action, and never request background location. */
export async function requestDevicePermission(kind: SystemPermission): Promise<DevicePermission> {
  const current = await getDevicePermission(kind);
  if (current.granted) return current;
  if (!current.canAskAgain) {
    await Linking.openSettings();
    return current;
  }
  return devicePermissions[kind].request();
}

/** Feature entry points must respect saved app opt-outs before touching native APIs. */
export async function requestDeviceAccess(kind: Exclude<SystemPermission, 'notifications'>) {
  if (!isDeviceFeatureEnabled(kind)) return false;
  const permission = await requestDevicePermission(kind);
  return permission.granted && isDeviceFeatureEnabled(kind);
}

export async function ensureNotificationChannel() {
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync('default', {
      name: i18n.t('settings.permissions.notificationChannel'),
      importance: AndroidImportance.DEFAULT,
    });
  }
}

export function configureNotificationPresentation() {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}
