import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import SubscriptionForm from '../components/SubscriptionForm';
import { getSubscriptions, updateSubscription, deleteSubscription, Subscription } from '../utils/storage';
import { scheduleSubscriptionNotifications, cancelSubscriptionNotifications } from '../utils/notifications';

export default function DetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [subscription, setSubscription] = useState<Subscription | null>(null);

  useEffect(() => {
    loadSub();
  }, [id]);

  const loadSub = async () => {
    const all = await getSubscriptions();
    const sub = all.find(s => s.id === id);
    if (sub) setSubscription(sub);
  };

  const handleSave = async (updatedSub: Subscription) => {
    await updateSubscription(updatedSub);
    await scheduleSubscriptionNotifications(updatedSub);
    router.back();
  };

  const handleDelete = async (subId: string) => {
    await deleteSubscription(subId);
    await cancelSubscriptionNotifications(subId);
    router.back();
  };

  if (!subscription) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#7C6BFF" />
      </View>
    );
  }

  return (
    <SubscriptionForm
      existing={subscription}
      onSave={handleSave}
      onDelete={handleDelete}
      onCancel={() => router.back()}
    />
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: '#0F0F14', justifyContent: 'center', alignItems: 'center' }
});
