import DateTimePicker from "@react-native-community/datetimepicker";
import { useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";

import { useRepositories } from "../../data/DatabaseProvider";
import { maskBrl } from "../../domain/money";
import { PAYMENT_LABELS, PAYMENT_METHODS, type Category } from "../../domain/models";
import { brToIso, isoToBr, todayIso } from "../../domain/text";
import type { FieldErrors } from "../../domain/validation";
import { createExpense } from "../../services/expenses";
import { CategoryChips, Chip } from "../../ui/CategoryPicker";
import { Snackbar, showToast, usesNativeToast } from "../../ui/Snackbar";
import { colors, spacing } from "../../ui/theme";

const initial = () => ({
  date: isoToBr(todayIso()),
  description: "",
  amount: "",
  paymentMethod: "debito" as string,
  categoryId: null as string | null,
  recurring: false,
});

type Form = ReturnType<typeof initial>;

function pickerValue(brDate: string): Date {
  const [year, month, day] = brToIso(brDate).split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export default function Nova() {
  const repos = useRepositories();
  const [form, setForm] = useState(initial);
  const [categories, setCategories] = useState<Category[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const dismissSnackbar = useCallback(() => setSnackbar(null), []);

  function notifySuccess(message: string) {
    if (usesNativeToast()) {
      showToast(message);
    } else {
      setSnackbar(message);
    }
  }

  useFocusEffect(
    useCallback(() => {
      void repos.listCategories().then(setCategories);
    }, [repos]),
  );

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  async function submit() {
    if (saving) {
      return;
    }
    setSaving(true);
    try {
      const result = await createExpense(repos, { ...form, date: brToIso(form.date) });
      if (!result.ok) {
        setErrors(result.errors);
        setSaveError(null);
        return;
      }
      setErrors({});
      const label = categories.find((category) => category.id === result.expense.categoryId)?.label ?? "Outros";
      setSaveError(null);
      notifySuccess(
        result.decision.reviewRequired
          ? `Despesa salva em ${label}. Revise a categoria na aba Revisar.`
          : `Despesa salva em ${label}.`,
      );
      // Mantém data, categoria, pagamento e recorrência para lançamentos em sequência.
      setForm((current) => ({ ...current, description: "", amount: "" }));
    } catch {
      setSaveError("Não foi possível salvar a despesa. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.screen}>
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Field label="Data" error={errors.date}>
        <Pressable
          style={styles.input}
          onPress={() => setPickerOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Data"
        >
          <Text style={styles.dateText}>{form.date}</Text>
        </Pressable>
        {pickerOpen ? (
          <DateTimePicker
            value={pickerValue(form.date)}
            mode="date"
            display={Platform.OS === "ios" ? "inline" : "default"}
            onValueChange={(_event, selected) => {
              set("date", isoToBr(todayIso(selected)));
              setPickerOpen(false);
            }}
            onDismiss={() => setPickerOpen(false)}
          />
        ) : null}
      </Field>

      <Field label="Descrição" error={errors.description}>
        <TextInput
          style={styles.input}
          value={form.description}
          onChangeText={(value) => set("description", value)}
          maxLength={120}
          accessibilityLabel="Descrição"
        />
      </Field>

      <Field label="Valor (R$)" error={errors.amount}>
        <TextInput
          style={styles.input}
          value={form.amount}
          onChangeText={(value) => set("amount", maskBrl(value))}
          placeholder="0,00"
          keyboardType="number-pad"
          accessibilityLabel="Valor"
        />
      </Field>

      <Field label="Pagamento" error={errors.paymentMethod}>
        <View style={styles.row}>
          {PAYMENT_METHODS.map((method) => (
            <Chip
              key={method}
              label={PAYMENT_LABELS[method]}
              selected={form.paymentMethod === method}
              onPress={() => set("paymentMethod", method)}
            />
          ))}
        </View>
      </Field>

      <Field label="Categoria">
        <CategoryChips
          categories={categories}
          selectedId={form.categoryId}
          onSelect={(id) => set("categoryId", id)}
          automaticLabel="Automática"
        />
      </Field>

      <View style={styles.switchRow}>
        <Text style={styles.label}>Despesa recorrente</Text>
        <Switch value={form.recurring} onValueChange={(value) => set("recurring", value)} accessibilityLabel="Recorrente" />
      </View>

      {saveError ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {saveError}
        </Text>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Redefinir"
          disabled={saving}
          onPress={() => {
            setForm(initial());
            setErrors({});
            setSaveError(null);
          }}
          style={styles.secondary}
        >
          <Text style={styles.secondaryText}>Redefinir</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={() => void submit()}
          style={[styles.primary, saving && styles.disabled]}
        >
          <Text style={styles.primaryText}>{saving ? "Salvando..." : "Salvar"}</Text>
        </Pressable>
      </View>
    </ScrollView>
    <Snackbar message={snackbar} onDismiss={dismissSnackbar} />
    </View>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  notice: { fontSize: 13, color: colors.muted },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    backgroundColor: colors.surface,
    color: colors.text,
  },
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  dateText: { color: colors.text },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: spacing.sm },
  switchRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  error: { color: "#B00020" },
  primary: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 12, paddingHorizontal: 24 },
  primaryText: { color: colors.surface, fontWeight: "700" },
  disabled: { opacity: 0.6 },
  secondary: { borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.border },
  secondaryText: { color: colors.text },
});
