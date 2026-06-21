import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { getGlobalCurrency, GlobalCurrency, setGlobalCurrency } from '../utils/storage';

const CURRENCIES: GlobalCurrency[] = ['$', '₹', '£', '€'];

export default function SettingsScreen() {
  const router = useRouter();
  const [currency, setCurrency] = useState<GlobalCurrency>('£');

  useEffect(() => {
    loadCurrency();
  }, []);

  const loadCurrency = async () => {
    const savedCurrency = await getGlobalCurrency();
    setCurrency(savedCurrency);
  };

  const handleCurrencyChange = async (value: GlobalCurrency) => {
    setCurrency(value);
    await setGlobalCurrency(value);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Global Currency</Text>
      <Text style={styles.subtext}>This controls the currency symbol shown on the dashboard total.</Text>

      <View style={styles.chipRow}>
        {CURRENCIES.map((option) => {
          const active = option === currency;
          return (
            <TouchableOpacity
              key={option}
              onPress={() => handleCurrencyChange(option)}
              style={[styles.chip, active && styles.chipActive]}
              activeOpacity={0.85}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{option}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.85}>
        <Text style={styles.backButtonText}>Back</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F14', padding: 20 },
  title: { color: '#F0EFF8', fontSize: 24, fontWeight: 'bold', marginBottom: 10 },
  subtext: { color: '#8884A8', fontSize: 16, lineHeight: 24, marginBottom: 20 },
  chipRow: { flexDirection: 'row', gap: 12, marginBottom: 24, flexWrap: 'wrap' },
  chip: {
    backgroundColor: '#22222F',
    borderWidth: 1,
    borderColor: '#2E2E40',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    minWidth: 64,
    alignItems: 'center',
  },
  chipActive: {
    backgroundColor: '#7C6BFF22',
    borderColor: '#7C6BFF',
  },
  chipText: { color: '#8884A8', fontSize: 18, fontWeight: '600' },
  chipTextActive: { color: '#F0EFF8' },
  backButton: {
    backgroundColor: '#22222F',
    borderWidth: 1,
    borderColor: '#2E2E40',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  backButtonText: { color: '#F0EFF8', fontSize: 16, fontWeight: '600' },
});
