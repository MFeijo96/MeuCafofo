import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import type { Category } from "../domain/models";
import { colors, spacing } from "./theme";

type ChipsProps = {
  categories: readonly Category[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  // Quando definido, exibe a opção "Automática" (valor nulo).
  automaticLabel?: string;
};

export function CategoryChips({ categories, selectedId, onSelect, automaticLabel }: ChipsProps) {
  return (
    <View style={styles.chips}>
      {automaticLabel ? (
        <Chip label={automaticLabel} selected={selectedId === null} onPress={() => onSelect(null)} />
      ) : null}
      {categories
        .filter((category) => category.isActive)
        .map((category) => (
          <Chip
            key={category.id}
            label={category.label}
            selected={selectedId === category.id}
            onPress={() => onSelect(category.id)}
          />
        ))}
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

type ModalProps = {
  visible: boolean;
  title: string;
  categories: readonly Category[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
};

export function CategoryModal({ visible, title, categories, selectedId, onSelect, onClose }: ModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text accessibilityRole="header" style={styles.sheetTitle}>
            {title}
          </Text>
          <CategoryChips
            categories={categories}
            selectedId={selectedId}
            onSelect={(id) => id && onSelect(id)}
          />
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.cancel}>
            <Text style={styles.cancelText}>Cancelar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text },
  chipTextSelected: { color: colors.surface, fontWeight: "600" },
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    backgroundColor: colors.background,
    padding: spacing.lg,
    gap: spacing.md,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  sheetTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
  cancel: { alignItems: "center", padding: spacing.sm },
  cancelText: { color: colors.primary, fontWeight: "600" },
});
