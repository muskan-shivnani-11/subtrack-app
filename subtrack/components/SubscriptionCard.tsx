import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Subscription } from '../utils/storage';

export default function SubscriptionCard({
  subscription,
  onPress,
}: {
  subscription: Subscription;
  onPress: () => void;
}) {
  const { name, amount, currency, billingCycle, isTrial, trialEndDate } = subscription;

  let details = `${billingCycle} • ${subscription.category}`;
  if (isTrial && trialEndDate) {
    details += ` • Trial ends ${trialEndDate}`;
  }

  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.info}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.details}>{details}</Text>
        {isTrial && <View style={styles.trialBadge}><Text style={styles.trialText}>Trial</Text></View>}
      </View>
      <View style={styles.priceContainer}>
        <Text style={styles.price}>{currency}{amount}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1A1A24',
    padding: 16,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2E2E40',
  },
  info: { flex: 1 },
  name: { color: '#F0EFF8', fontSize: 16, fontWeight: '600', marginBottom: 4 },
  details: { color: '#8884A8', fontSize: 13, textTransform: 'capitalize', marginBottom: 4 },
  trialBadge: {
    backgroundColor: '#FFB34722',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  trialText: {
    color: '#FFB347',
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  priceContainer: { alignItems: 'flex-end', justifyContent: 'center' },
  price: { color: '#F0EFF8', fontSize: 16, fontWeight: 'bold' },
});
