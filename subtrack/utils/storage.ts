import * as SQLite from 'expo-sqlite';

export type BillingCycle = "weekly" | "monthly" | "quarterly" | "yearly" | "custom";
export type GlobalCurrency = "$" | "₹" | "£" | "€";

export type Subscription = {
  id: string;
  name: string;
  amount: string;
  currency: string;
  billingCycle: BillingCycle;
  startDate: string;        // ISO date string YYYY-MM-DD
  category: string;
  remindDaysBefore: number;
  notes: string;
  isTrial: boolean;
  trialEndDate: string;     // ISO date string, only used if isTrial
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('subtrack.db').then(async (db) => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS subscriptions (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          amount TEXT NOT NULL,
          currency TEXT NOT NULL,
          billingCycle TEXT NOT NULL,
          startDate TEXT NOT NULL,
          category TEXT NOT NULL,
          remindDaysBefore INTEGER NOT NULL,
          notes TEXT,
          isTrial INTEGER NOT NULL,
          trialEndDate TEXT
        );

        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
      `);
      return db;
    });
  }
  return dbPromise;
}

export async function getSubscriptions(): Promise<Subscription[]> {
  const db = await getDatabase();
  const allRows = await db.getAllAsync('SELECT * FROM subscriptions');
  return allRows.map((row: any) => ({
    ...row,
    isTrial: row.isTrial === 1
  }));
}

export async function addSubscription(sub: Subscription) {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO subscriptions (id, name, amount, currency, billingCycle, startDate, category, remindDaysBefore, notes, isTrial, trialEndDate) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sub.id, sub.name, sub.amount, sub.currency, sub.billingCycle,
      sub.startDate, sub.category, sub.remindDaysBefore, sub.notes,
      sub.isTrial ? 1 : 0, sub.trialEndDate || ''
    ]
  );
}

export async function updateSubscription(sub: Subscription) {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE subscriptions SET name = ?, amount = ?, currency = ?, billingCycle = ?, startDate = ?, category = ?, remindDaysBefore = ?, notes = ?, isTrial = ?, trialEndDate = ? WHERE id = ?`,
    [
      sub.name, sub.amount, sub.currency, sub.billingCycle,
      sub.startDate, sub.category, sub.remindDaysBefore, sub.notes,
      sub.isTrial ? 1 : 0, sub.trialEndDate || '', sub.id
    ]
  );
}

export async function deleteSubscription(id: string) {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM subscriptions WHERE id = ?`, [id]);
}

export async function getAppSetting(key: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    `SELECT value FROM app_settings WHERE key = ?`,
    [key]
  );
  return row?.value ?? null;
}

export async function setAppSetting(key: string, value: string) {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)`,
    [key, value]
  );
}

export async function getGlobalCurrency(): Promise<GlobalCurrency> {
  const value = await getAppSetting('global_currency');
  if (value === '$' || value === '₹' || value === '£' || value === '€') {
    return value;
  }

  return '£';
}

export async function setGlobalCurrency(currency: GlobalCurrency) {
  await setAppSetting('global_currency', currency);
}
