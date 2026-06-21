import { getAppSetting, GlobalCurrency, setAppSetting } from './storage';

const EXCHANGE_API_URL = 'https://open.er-api.com/v6/latest/USD';
const EXCHANGE_CACHE_KEY = 'exchange_rates_cache_v1';

export const CURRENCY_CODE_BY_SYMBOL: Record<GlobalCurrency, 'USD' | 'INR' | 'GBP' | 'EUR'> = {
  '$': 'USD',
  '₹': 'INR',
  '£': 'GBP',
  '€': 'EUR',
};

export const CURRENCY_LABEL_BY_SYMBOL: Record<GlobalCurrency, string> = {
  '$': 'USD',
  '₹': 'INR',
  '£': 'GBP',
  '€': 'EUR',
};

type ExchangeRatesResponse = {
  result: string;
  time_last_update_utc: string;
  rates: Record<string, number>;
};

export type ExchangeRatesSnapshot = {
  updatedAt: string;
  rates: Record<string, number>;
  source: 'live' | 'cache';
};

export async function getLatestExchangeRates(): Promise<ExchangeRatesSnapshot> {
  try {
    const response = await fetch(EXCHANGE_API_URL);
    if (!response.ok) {
      throw new Error(`Exchange rate request failed with ${response.status}`);
    }

    const data = (await response.json()) as ExchangeRatesResponse;
    if (data.result !== 'success' || !data.rates?.USD) {
      throw new Error('Exchange rate payload was invalid');
    }

    const snapshot: ExchangeRatesSnapshot = {
      updatedAt: data.time_last_update_utc,
      rates: data.rates,
      source: 'live',
    };

    await setAppSetting(EXCHANGE_CACHE_KEY, JSON.stringify(snapshot));
    return snapshot;
  } catch (error) {
    const cached = await getAppSetting(EXCHANGE_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as ExchangeRatesSnapshot;
      return { ...parsed, source: 'cache' };
    }
    throw error;
  }
}

export function convertCurrencyAmount(
  amount: number,
  fromSymbol: GlobalCurrency,
  toSymbol: GlobalCurrency,
  rates: Record<string, number>
) {
  const fromCode = CURRENCY_CODE_BY_SYMBOL[fromSymbol];
  const toCode = CURRENCY_CODE_BY_SYMBOL[toSymbol];

  const fromRate = rates[fromCode];
  const toRate = rates[toCode];

  if (!fromRate || !toRate) {
    return amount;
  }

  const amountInUsd = amount / fromRate;
  return amountInUsd * toRate;
}
