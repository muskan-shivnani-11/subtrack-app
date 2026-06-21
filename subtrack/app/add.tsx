import React from 'react';
import { useRouter } from 'expo-router';
import SubscriptionForm from '../components/SubscriptionForm';
import { addSubscription, Subscription } from '../utils/storage';
import { scheduleSubscriptionNotifications } from '../utils/notifications';

export default function AddScreen() {
  const router = useRouter();

  const handleSave = async (sub: Subscription) => {
    await addSubscription(sub);
    await scheduleSubscriptionNotifications(sub);
    router.back();
  };

  return (
    <SubscriptionForm
      onSave={handleSave}
      onCancel={() => router.back()}
    />
  );
}
