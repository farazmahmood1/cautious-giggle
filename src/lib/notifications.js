import {Platform, PermissionsAndroid} from 'react-native';
import PushNotification from 'react-native-push-notification';

export function configurePushNotifications() {
  PushNotification.configure({
    onRegister: function (token) {
      console.log('[Push] Token:', token);
      // TODO: Send token to backend to enable server-sent push notifications
    },
    onNotification: function (notification) {
      console.log('[Push] Notification:', notification);
    },
    permissions: {
      alert: true,
      badge: true,
      sound: true,
    },
    popInitialNotification: true,
    requestPermissions: Platform.OS === 'ios',
  });

  // Create notification channels for Android
  PushNotification.createChannel(
    {
      channelId: 'forrof-default',
      channelName: 'Forrof Tracker',
      channelDescription: 'General notifications',
      importance: 4,
      vibrate: true,
    },
    created => console.log(`[Push] Channel created: ${created}`),
  );

  PushNotification.createChannel(
    {
      channelId: 'forrof-leave',
      channelName: 'Leave Updates',
      channelDescription: 'Leave approval and rejection notifications',
      importance: 4,
      vibrate: true,
    },
    created => console.log(`[Push] Leave channel created: ${created}`),
  );

  PushNotification.createChannel(
    {
      channelId: 'forrof-reminder',
      channelName: 'Reminders',
      channelDescription: 'Timer and standup reminders',
      importance: 3,
      vibrate: true,
    },
    created => console.log(`[Push] Reminder channel created: ${created}`),
  );
}

export function showLocalNotification(title, message, channelId = 'forrof-default') {
  PushNotification.localNotification({
    channelId,
    title,
    message,
    playSound: true,
    soundName: 'default',
  });
}

export function scheduleNotification(title, message, date, channelId = 'forrof-reminder') {
  PushNotification.localNotificationSchedule({
    channelId,
    title,
    message,
    date,
    allowWhileIdle: true,
  });
}

export async function requestPermissions() {
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }
  return true;
}
