import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { getGlobalCurrency, getSubscriptions, GlobalCurrency, Subscription } from '../utils/storage';
import { requestNotificationPermissions } from '../utils/notifications';
import SubscriptionCard from '../components/SubscriptionCard';
import MagicAdd from '../components/MagicAdd';
import { CURRENCY_LABEL_BY_SYMBOL, convertCurrencyAmount, getLatestExchangeRates } from '../utils/exchangeRates';

function getMonthlyAmount(subscription: Subscription) {
  const amount = parseFloat(subscription.amount) || 0;

  if (subscription.billingCycle === 'monthly') return amount;
  if (subscription.billingCycle === 'yearly') return amount / 12;
  if (subscription.billingCycle === 'weekly') return amount * 4.33;
  if (subscription.billingCycle === 'quarterly') return amount / 3;
  return amount;
}

function formatAmount(symbol: GlobalCurrency, amount: number) {
  return `${symbol}${amount.toFixed(2)}`;
}

export default function Dashboard() {
  const router = useRouter();
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [totalSpend, setTotalSpend] = useState(0);
  const [globalCurrency, setGlobalCurrency] = useState<GlobalCurrency>('£');
  const [currencyBreakdown, setCurrencyBreakdown] = useState('');
  const [rateMeta, setRateMeta] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadData();
      requestNotificationPermissions();
    }, [])
  );

  const loadData = async () => {
    const [data, currency] = await Promise.all([
      getSubscriptions(),
      getGlobalCurrency(),
    ]);

    const exchangeSnapshot = await getLatestExchangeRates().catch(() => ({
      updatedAt: '',
      rates: { USD: 1, INR: 1, GBP: 1, EUR: 1 },
      source: 'cache' as const,
    }));
    
    // Sort by next renewal date
    data.sort((a, b) => {
      const dateA = a.isTrial && a.trialEndDate ? new Date(a.trialEndDate) : new Date(a.startDate);
      const dateB = b.isTrial && b.trialEndDate ? new Date(b.trialEndDate) : new Date(b.startDate);
      return dateA.getTime() - dateB.getTime();
    });

    setSubs(data);
    setGlobalCurrency(currency);
    
    let convertedTotal = 0;
    const subtotals: Partial<Record<GlobalCurrency, number>> = {};

    data.forEach((subscription) => {
      const monthlyAmount = getMonthlyAmount(subscription);
      const symbol = subscription.currency as GlobalCurrency;

      if (symbol === '$' || symbol === '₹' || symbol === '£' || symbol === '€') {
        subtotals[symbol] = (subtotals[symbol] ?? 0) + monthlyAmount;
        convertedTotal += convertCurrencyAmount(
          monthlyAmount,
          symbol,
          currency,
          exchangeSnapshot.rates
        );
      } else {
        convertedTotal += monthlyAmount;
      }
    });

    const breakdown = (['$', '₹', '£', '€'] as GlobalCurrency[])
      .filter((symbol) => (subtotals[symbol] ?? 0) > 0)
      .map((symbol) => `${formatAmount(symbol, subtotals[symbol] ?? 0)} ${CURRENCY_LABEL_BY_SYMBOL[symbol]}`)
      .join('  •  ');

    setCurrencyBreakdown(breakdown);
    setRateMeta(
      !exchangeSnapshot.updatedAt
        ? 'Exchange rates unavailable'
        : exchangeSnapshot.source === 'live'
        ? `Using live exchange rates`
        : `Using cached exchange rates`
    );
    setTotalSpend(convertedTotal);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Monthly Spend</Text>
            {!!currencyBreakdown && <Text style={styles.breakdownText}>{currencyBreakdown}</Text>}
            <Text style={styles.spendText}>{globalCurrency}{totalSpend.toFixed(2)}</Text>
            {!!rateMeta && <Text style={styles.rateMetaText}>{rateMeta}</Text>}
          </View>
          <TouchableOpacity
            style={styles.settingsButton}
            onPress={() => router.push('/settings')}
            activeOpacity={0.85}
          >
            <Text style={styles.settingsButtonText}>Settings</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ paddingTop: 16 }}>
        <MagicAdd onAdded={loadData} />
      </View>
      
      <FlatList
        data={subs}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SubscriptionCard 
            subscription={item} 
            onPress={() => router.push(`/${item.id}` as any)} 
          />
        )}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={styles.emptyText}>No subscriptions yet. Tap + to add one.</Text>}
      />

      <TouchableOpacity style={styles.fab} onPress={() => router.push('/add')}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F0F14' },
  header: { padding: 20, backgroundColor: '#1A1A24', borderBottomWidth: 1, borderBottomColor: '#2E2E40' },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  title: { color: '#8884A8', fontSize: 14, textTransform: 'uppercase', fontWeight: 'bold' },
  breakdownText: { color: '#B8B4D3', fontSize: 13, marginTop: 8, lineHeight: 18 },
  spendText: { color: '#F0EFF8', fontSize: 36, fontWeight: 'bold', marginTop: 8 },
  rateMetaText: { color: '#8884A8', fontSize: 12, marginTop: 6 },
  settingsButton: {
    backgroundColor: '#22222F',
    borderWidth: 1,
    borderColor: '#2E2E40',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  settingsButtonText: { color: '#F0EFF8', fontSize: 14, fontWeight: '600' },
  list: { paddingHorizontal: 16, paddingBottom: 100 },
  emptyText: { color: '#8884A8', textAlign: 'center', marginTop: 40 },
  fab: {
    position: 'absolute', bottom: 30, right: 30,
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: '#7C6BFF',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4,
  },
  fabText: { color: '#FFF', fontSize: 32, fontWeight: '300', marginTop: -4 },
});
