import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  Platform,
  KeyboardAvoidingView,
  Alert,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Subscription, BillingCycle } from "../utils/storage";

// ─── Types ────────────────────────────────────────────────────────────────────

type Props = {
  existing?: Subscription;
  onSave: (sub: Subscription) => void;
  onDelete?: (id: string) => void;
  onCancel: () => void;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES = [
  "Streaming", "Music", "Gaming", "Fitness",
  "Productivity", "News", "Cloud", "Food", "Finance", "Other",
];

const BILLING_CYCLES: { label: string; value: BillingCycle }[] = [
  { label: "Weekly",    value: "weekly"    },
  { label: "Monthly",   value: "monthly"   },
  { label: "Quarterly", value: "quarterly" },
  { label: "Yearly",    value: "yearly"    },
  { label: "Custom",    value: "custom"    },
];

const REMIND_OPTIONS = [1, 2, 3, 5, 7, 14];

const CURRENCIES = ["$", "₹", "£", "€"];

const PALETTE = {
  bg:          "#0F0F14",
  surface:     "#1A1A24",
  surfaceHigh: "#22222F",
  border:      "#2E2E40",
  accent:      "#7C6BFF",
  accentSoft:  "#7C6BFF22",
  textPrimary: "#F0EFF8",
  textSecond:  "#8884A8",
  danger:      "#FF5C7A",
  trial:       "#FFB347",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeid() {
  return Math.random().toString(36).slice(2, 10);
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Label({ text }: { text: string }) {
  return <Text style={styles.label}>{text}</Text>;
}

function SectionCard({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

function ChipRow<T extends string>({
  options,
  selected,
  onSelect,
  accent,
}: {
  options: T[];
  selected: T;
  onSelect: (v: T) => void;
  accent?: string;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
      {options.map((opt) => {
        const active = opt === selected;
        return (
          <TouchableOpacity
            key={opt}
            onPress={() => onSelect(opt)}
            style={[
              styles.chip,
              active && { backgroundColor: accent ?? PALETTE.accentSoft, borderColor: accent ? accent + "88" : PALETTE.accent },
            ]}
          >
            <Text style={[styles.chipText, active && { color: PALETTE.textPrimary }]}>
              {opt}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

function DatePickerButton({ date, onChange }: { date: Date, onChange: (d: Date) => void }) {
  const [show, setShow] = useState(false);

  return (
    <View style={styles.datePickerWrap}>
      {Platform.OS === 'android' && (
        <TouchableOpacity style={styles.dateButton} onPress={() => setShow(true)}>
          <Text style={styles.dateButtonText}>{date.toLocaleDateString()} 📅</Text>
        </TouchableOpacity>
      )}
      {(show || Platform.OS === 'ios') && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={(e, d) => {
            if (Platform.OS === 'android') setShow(false);
            if (d) onChange(d);
          }}
          themeVariant="dark"
          style={Platform.OS === 'ios' ? { alignSelf: 'flex-start', marginTop: 4, marginBottom: 8 } : {}}
        />
      )}
    </View>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function SubscriptionForm({ existing, onSave, onDelete, onCancel }: Props) {
  const isEdit = !!existing;

  const [name,         setName]         = useState(existing?.name ?? "");
  const [amount,       setAmount]       = useState(existing?.amount ?? "");
  const [currency,     setCurrency]     = useState(existing?.currency ?? "$");
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(existing?.billingCycle ?? "monthly");
  
  const [startDate,    setStartDate]    = useState<Date>(existing?.startDate ? new Date(existing.startDate) : new Date());
  const [trialDate,    setTrialDate]    = useState<Date>(existing?.trialEndDate ? new Date(existing.trialEndDate) : new Date());
  
  const [category,     setCategory]     = useState(existing?.category ?? "");
  const [remindDays,   setRemindDays]   = useState(existing?.remindDaysBefore ?? 3);
  const [notes,        setNotes]        = useState(existing?.notes ?? "");
  const [isTrial,      setIsTrial]      = useState(existing?.isTrial ?? false);

  const [errors, setErrors] = useState<Record<string, string>>({});

  // ── Validation ──
  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!name.trim())                        e.name     = "Name is required";
    if (!amount || isNaN(parseFloat(amount))) e.amount  = "Enter a valid amount";
    if (parseFloat(amount) <= 0)             e.amount   = "Amount must be greater than 0";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  // ── Save ──
  function handleSave() {
    if (!validate()) return;
    
    // ISO format YYYY-MM-DD
    const isoStart = startDate.toISOString().split("T")[0];
    const isoTrial = trialDate.toISOString().split("T")[0];
    const today = new Date().toISOString().split("T")[0];

    const sub: Subscription = {
      id:               existing?.id ?? makeid(),
      name:             name.trim(),
      amount:           parseFloat(amount).toFixed(2),
      currency,
      billingCycle,
      // If it's a trial, we just default start date to today to keep db schema happy
      startDate:        isTrial ? today : isoStart,
      category:         category || "Other",
      remindDaysBefore: remindDays,
      notes:            notes.trim(),
      isTrial,
      trialEndDate:     isTrial ? isoTrial : "",
    };
    onSave(sub);
  }

  // ── Delete ──
  function handleDelete() {
    Alert.alert(
      "Remove subscription",
      `Remove "${name}" permanently?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => onDelete?.(existing!.id) },
      ]
    );
  }

  // ── Yearly cost preview ──
  const yearlyMultiplier: Record<BillingCycle, number> = {
    weekly: 52, monthly: 12, quarterly: 4, yearly: 1, custom: 0,
  };
  const parsedAmount = parseFloat(amount);
  const multiplier = yearlyMultiplier[billingCycle];
  const yearlyCost = !isNaN(parsedAmount) && multiplier > 0
    ? (parsedAmount * multiplier).toFixed(2)
    : null;

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onCancel} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>{isEdit ? "Edit" : "Add"} subscription</Text>
          <View style={{ width: 60 }} />
        </View>

        {/* ── Name + Currency + Amount ── */}
        <SectionCard>
          <Label text="Service name" />
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            placeholder="e.g. Spotify, iCloud, Netflix"
            placeholderTextColor={PALETTE.textSecond}
            value={name}
            onChangeText={(t) => { setName(t); setErrors((e) => ({ ...e, name: "" })); }}
            returnKeyType="next"
            autoCapitalize="words"
          />
          {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}

          <View style={styles.row}>
            <View style={styles.currencyCol}>
              <Label text="Currency" />
              <ChipRow options={CURRENCIES} selected={currency} onSelect={setCurrency} />
            </View>
            <View style={styles.amountCol}>
              <Label text="Amount" />
              <TextInput
                style={[styles.input, errors.amount && styles.inputError]}
                placeholder="0.00"
                placeholderTextColor={PALETTE.textSecond}
                value={amount}
                onChangeText={(t) => { setAmount(t); setErrors((e) => ({ ...e, amount: "" })); }}
                keyboardType="decimal-pad"
                returnKeyType="done"
              />
              {errors.amount ? <Text style={styles.errorText}>{errors.amount}</Text> : null}
            </View>
          </View>

          {yearlyCost && !isTrial && (
            <View style={styles.preview}>
              <Text style={styles.previewText}>
                {currency}{yearlyCost} / year
              </Text>
            </View>
          )}
        </SectionCard>

        {/* ── Billing Cycle ── */}
        {!isTrial && (
          <SectionCard>
            <Label text="Billing cycle" />
            <View style={styles.cycleRow}>
              {BILLING_CYCLES.map(({ label, value }) => {
                const active = billingCycle === value;
                return (
                  <TouchableOpacity
                    key={value}
                    onPress={() => setBillingCycle(value)}
                    style={[styles.cycleBtn, active && styles.cycleBtnActive]}
                  >
                    <Text style={[styles.cycleBtnText, active && styles.cycleBtnTextActive]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </SectionCard>
        )}

        {/* ── Dates ── */}
        <SectionCard>
          {/* Trial toggle */}
          <View style={styles.trialRow}>
            <View>
              <Text style={styles.trialLabel}>Free trial</Text>
              <Text style={styles.trialSub}>Remind me before it converts to paid</Text>
            </View>
            <Switch
              value={isTrial}
              onValueChange={setIsTrial}
              trackColor={{ false: PALETTE.border, true: PALETTE.trial + "88" }}
              thumbColor={isTrial ? PALETTE.trial : PALETTE.textSecond}
            />
          </View>

          {isTrial ? (
            <View style={{ marginTop: 12 }}>
              <Label text="Trial end date" />
              <DatePickerButton date={trialDate} onChange={setTrialDate} />
            </View>
          ) : (
            <View style={{ marginTop: 12 }}>
              <Label text="Start / renewal date" />
              <DatePickerButton date={startDate} onChange={setStartDate} />
            </View>
          )}
        </SectionCard>

        {/* ── Category ── */}
        <SectionCard>
          <Label text="Category" />
          <ChipRow options={CATEGORIES} selected={category} onSelect={setCategory} />
        </SectionCard>

        {/* ── Reminder ── */}
        <SectionCard>
          <Label text="Remind me before renewal" />
          <View style={styles.remindRow}>
            {REMIND_OPTIONS.map((days) => {
              const active = remindDays === days;
              return (
                <TouchableOpacity
                  key={days}
                  onPress={() => setRemindDays(days)}
                  style={[styles.remindBtn, active && styles.remindBtnActive]}
                >
                  <Text style={[styles.remindBtnText, active && styles.remindBtnTextActive]}>
                    {days}d
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </SectionCard>

        {/* ── Notes ── */}
        <SectionCard>
          <Label text="Notes (optional)" />
          <TextInput
            style={[styles.input, styles.notesInput]}
            placeholder="e.g. shared with family, use for work..."
            placeholderTextColor={PALETTE.textSecond}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </SectionCard>

        {/* ── Actions ── */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
          <Text style={styles.saveBtnText}>{isEdit ? "Save changes" : "Add subscription"}</Text>
        </TouchableOpacity>

        {isEdit && onDelete && (
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} activeOpacity={0.85}>
            <Text style={styles.deleteBtnText}>Remove subscription</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PALETTE.bg,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 0,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 20,
  },
  cancelBtn: {
    width: 60,
  },
  cancelText: {
    color: PALETTE.textSecond,
    fontSize: 16,
  },
  title: {
    color: PALETTE.textPrimary,
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: 0.2,
  },

  // Card
  card: {
    backgroundColor: PALETTE.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },

  // Label
  label: {
    color: PALETTE.textSecond,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 8,
    marginTop: 4,
  },

  // Input
  input: {
    backgroundColor: PALETTE.surfaceHigh,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PALETTE.border,
    color: PALETTE.textPrimary,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 4,
  },
  inputError: {
    borderColor: PALETTE.danger,
  },
  errorText: {
    color: PALETTE.danger,
    fontSize: 12,
    marginBottom: 6,
    marginTop: 2,
  },
  notesInput: {
    height: 80,
    paddingTop: 12,
  },

  // Row layouts
  row: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  currencyCol: {
    width: 130,
  },
  amountCol: {
    flex: 1,
  },

  // Yearly preview
  preview: {
    marginTop: 10,
    backgroundColor: PALETTE.accentSoft,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: "flex-start",
  },
  previewText: {
    color: PALETTE.accent,
    fontSize: 13,
    fontWeight: "600",
  },

  // Billing cycle
  cycleRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  cycleBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PALETTE.border,
    backgroundColor: PALETTE.surfaceHigh,
  },
  cycleBtnActive: {
    backgroundColor: PALETTE.accentSoft,
    borderColor: PALETTE.accent,
  },
  cycleBtnText: {
    color: PALETTE.textSecond,
    fontSize: 14,
    fontWeight: "500",
  },
  cycleBtnTextActive: {
    color: PALETTE.textPrimary,
  },

  // Trial
  trialRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  trialLabel: {
    color: PALETTE.textPrimary,
    fontSize: 15,
    fontWeight: "500",
  },
  trialSub: {
    color: PALETTE.textSecond,
    fontSize: 12,
    marginTop: 2,
  },

  // Dates
  datePickerWrap: {
    flexDirection: "row",
    alignItems: "center",
  },
  dateButton: {
    backgroundColor: PALETTE.surfaceHigh,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: PALETTE.border,
    marginTop: 4,
  },
  dateButtonText: {
    color: PALETTE.textPrimary,
    fontSize: 15,
  },

  // Category chips
  chipScroll: {
    marginBottom: 4,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PALETTE.border,
    backgroundColor: PALETTE.surfaceHigh,
    marginRight: 8,
  },
  chipText: {
    color: PALETTE.textSecond,
    fontSize: 14,
  },

  // Remind
  remindRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  remindBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PALETTE.border,
    backgroundColor: PALETTE.surfaceHigh,
  },
  remindBtnActive: {
    backgroundColor: PALETTE.accentSoft,
    borderColor: PALETTE.accent,
  },
  remindBtnText: {
    color: PALETTE.textSecond,
    fontSize: 14,
    fontWeight: "500",
  },
  remindBtnTextActive: {
    color: PALETTE.textPrimary,
  },

  // Save / Delete
  saveBtn: {
    backgroundColor: PALETTE.accent,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 10,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  deleteBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: PALETTE.danger + "55",
    backgroundColor: PALETTE.danger + "11",
  },
  deleteBtnText: {
    color: PALETTE.danger,
    fontSize: 15,
    fontWeight: "600",
  },
});
