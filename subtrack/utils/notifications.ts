import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Subscription } from './storage';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function buildDateTrigger(date: Date): Notifications.NotificationTriggerInput {
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date,
  };
}

export async function requestNotificationPermissions() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  return finalStatus === 'granted';
}

export async function scheduleSubscriptionNotifications(sub: Subscription) {
  // First, cancel any existing notifications for this subscription
  await cancelSubscriptionNotifications(sub.id);

  if (sub.isTrial && sub.trialEndDate) {
    // Trial logic: 7 days, 5 days, 3 days, 2 days, 1 day, 0 days
    const trialEnd = new Date(sub.trialEndDate);
    trialEnd.setHours(9, 0, 0, 0); // notify at 9 AM

    const intervals = [7, 5, 3, 2, 1, 0];
    
    for (const daysBefore of intervals) {
      const triggerDate = new Date(trialEnd);
      triggerDate.setDate(triggerDate.getDate() - daysBefore);

      if (triggerDate > new Date()) {
        const body = daysBefore === 0 
          ? `Your free trial for ${sub.name} ends today!`
          : `Your free trial for ${sub.name} is ending in ${daysBefore} days.`;

        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Trial Ending Soon',
            body: body,
            data: { subscriptionId: sub.id },
          },
          trigger: buildDateTrigger(triggerDate),
        });
      }
    }
  } else {
    // Regular subscription logic based on remindDaysBefore
    const start = new Date(sub.startDate);
    start.setHours(9, 0, 0, 0); // 9 AM
    let nextRenewal = new Date(start);
    const now = new Date();

    // calculate next renewal
    while (nextRenewal <= now) {
      if (sub.billingCycle === 'monthly') {
        nextRenewal.setMonth(nextRenewal.getMonth() + 1);
      } else if (sub.billingCycle === 'yearly') {
        nextRenewal.setFullYear(nextRenewal.getFullYear() + 1);
      } else if (sub.billingCycle === 'weekly') {
        nextRenewal.setDate(nextRenewal.getDate() + 7);
      } else if (sub.billingCycle === 'quarterly') {
        nextRenewal.setMonth(nextRenewal.getMonth() + 3);
      } else {
        // custom or fallback: assume monthly for now
        nextRenewal.setMonth(nextRenewal.getMonth() + 1);
      }
    }

    const triggerDate = new Date(nextRenewal);
    triggerDate.setDate(triggerDate.getDate() - sub.remindDaysBefore);

    if (triggerDate > now) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Upcoming Renewal',
          body: `Your ${sub.name} subscription will renew in ${sub.remindDaysBefore} days for ${sub.currency}${sub.amount}.`,
          data: { subscriptionId: sub.id },
        },
        trigger: buildDateTrigger(triggerDate),
      });
    }
  }
}

export async function cancelSubscriptionNotifications(subscriptionId: string) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const notif of scheduled) {
    if (notif.content.data?.subscriptionId === subscriptionId) {
      await Notifications.cancelScheduledNotificationAsync(notif.identifier);
    }
  }
}
