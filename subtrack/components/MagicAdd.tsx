import React, { useRef, useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet, ActivityIndicator, Alert, Platform, Keyboard } from 'react-native';
import Constants from 'expo-constants';
import { addSubscription, Subscription } from '../utils/storage';
import { scheduleSubscriptionNotifications } from '../utils/notifications';

function getApiUrl() {
  const devHost =
    Constants.expoGoConfig?.debuggerHost?.split(':')[0] ??
    Constants.expoConfig?.hostUri?.split(':')[0];

  if (devHost) {
    return `http://${devHost}:3000/api/gemini`;
  }

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:3000/api/gemini'
    : 'http://localhost:3000/api/gemini';
}

const API_URL = getApiUrl();

type TrialDurationUnit = 'day' | 'week' | 'month' | 'year';

function toIsoDate(date: Date) {
  return date.toISOString().split('T')[0];
}

function calculateTrialEndDate(value?: number, unit?: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const durationValue = Number.isFinite(value) && value ? Number(value) : 14;
  const durationUnit: TrialDurationUnit =
    unit === 'day' || unit === 'week' || unit === 'month' || unit === 'year'
      ? unit
      : 'day';

  const trialEnd = new Date(today);

  if (durationUnit === 'day') {
    trialEnd.setDate(trialEnd.getDate() + durationValue);
  } else if (durationUnit === 'week') {
    trialEnd.setDate(trialEnd.getDate() + durationValue * 7);
  } else if (durationUnit === 'month') {
    trialEnd.setMonth(trialEnd.getMonth() + durationValue);
  } else {
    trialEnd.setFullYear(trialEnd.getFullYear() + durationValue);
  }

  return toIsoDate(trialEnd);
}

export default function MagicAdd({ onAdded }: { onAdded: () => void }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const handleMagicAdd = async () => {
    if (!text.trim()) {
      Alert.alert('Add details', 'Type or paste a subscription first, then tap Magic Add.');
      return;
    }

    setLoading(true);
    try {
      // NOTE: In production, point this to your deployed Vercel URL
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });

      if (!response.ok) {
        throw new Error("Failed to process request");
      }

      const data = await response.json();
      const startDate = toIsoDate(new Date());
      
      const sub: Subscription = {
        id: Math.random().toString(36).slice(2, 10),
        name: data.name || 'Unknown',
        amount: data.amount || '0.00',
        currency: data.currency || '$',
        billingCycle: data.billingCycle || 'monthly',
        startDate,
        category: 'Other',
        remindDaysBefore: data.remindDaysBefore || 3,
        notes: text,
        isTrial: !!data.isTrial,
        trialEndDate: data.isTrial
          ? calculateTrialEndDate(data.trialDurationValue, data.trialDurationUnit)
          : '',
      };

      await addSubscription(sub);
      await scheduleSubscriptionNotifications(sub);
      setText('');
      Keyboard.dismiss();
      inputRef.current?.blur();
      Alert.alert("✨ Success", `Magically added ${sub.name}!`);
      onAdded();
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Could not process your text. Make sure your Vercel API backend is running or deployed!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        ref={inputRef}
        style={styles.input}
        placeholder="Tap mic to dictate e.g. 'Netflix for $15/mo'..."
        placeholderTextColor="#8884A8"
        value={text}
        onChangeText={setText}
        multiline
        blurOnSubmit
        onSubmitEditing={() => {
          Keyboard.dismiss();
          inputRef.current?.blur();
        }}
      />
      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleMagicAdd}
        disabled={loading}
        activeOpacity={0.85}
      >
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>✨ Magic Add</Text>}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1A1A24',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: '#2E2E40',
  },
  input: {
    color: '#F0EFF8',
    fontSize: 16,
    minHeight: 40,
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#7C6BFF',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 15,
  }
});
