import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from "react-native";

import { useRepositories } from "../../data/DatabaseProvider";
import { FALLBACK_CATEGORY_ID } from "../../domain/categories";
import { buildExportCsv, buildExportJson } from "../../domain/export";
import type { Category } from "../../domain/models";
import { CategoryChips } from "../../ui/CategoryPicker";
import { colors, spacing } from "../../ui/theme";

export default function Mais() {
  const repos = useRepositories();
  const [categories, setCategories] = useState<Category[]>([]);
  const [newLabel, setNewLabel] = useState("");
  const [selected, setSelected] = useState<Category | null>(null);
  const [renameLabel, setRenameLabel] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setCategories(await repos.listCategories());
  }, [repos]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const run = async (action: () => Promise<string | void>) => {
    try {
      setMessage((await action()) ?? null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível concluir a operação.");
    }
  };

  const active = categories.filter((category) => category.isActive);

  const exportData = (format: "json" | "csv") =>
    run(async () => {
      const [expenses, all] = await Promise.all([repos.listExpenses(), repos.listCategories()]);
      const content =
        format === "json"
          ? buildExportJson(expenses, all, new Date().toISOString())
          : buildExportCsv(expenses, all);
      await Share.share({ message: content, title: `meucafofo.${format}` });
    });

  const confirmDelete = () =>
    Alert.alert(
      "Apagar todos os dados?",
      "Todas as despesas serão removidas deste aparelho. Esta ação não pode ser desfeita.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Apagar tudo",
          style: "destructive",
          onPress: () =>
            void run(async () => {
              await repos.deleteAllData();
              return "Todos os dados foram apagados.";
            }),
        },
      ],
    );

  const confirmMerge = (source: Category, target: Category) =>
    Alert.alert("Mesclar categorias?", `As despesas de “${source.label}” passarão para “${target.label}”.`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Mesclar",
        onPress: () =>
          void run(async () => {
            await repos.mergeCategories(source.id, target.id);
            setSelected(null);
            await reload();
            return "Categorias mescladas.";
          }),
      },
    ]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>
        Categorias
      </Text>
      <CategoryChips
        categories={active}
        selectedId={selected?.id ?? null}
        onSelect={(id) => {
          const category =
            id === selected?.id ? null : (active.find((item) => item.id === id) ?? null);
          setSelected(category);
          setRenameLabel(category?.label ?? "");
        }}
      />

      {selected ? (
        <View style={styles.card}>
          <Text style={styles.label}>Renomear “{selected.label}”</Text>
          <TextInput
            style={styles.input}
            value={renameLabel}
            onChangeText={setRenameLabel}
            accessibilityLabel="Novo nome"
          />
          <Button
            label="Renomear"
            onPress={() =>
              run(async () => {
                await repos.renameCategory(selected.id, renameLabel);
                setSelected(null);
                await reload();
                return "Categoria renomeada.";
              })
            }
          />
          {selected.id !== FALLBACK_CATEGORY_ID ? (
            <>
              <Text style={styles.label}>Mesclar em…</Text>
              <CategoryChips
                categories={active.filter((category) => category.id !== selected.id)}
                selectedId={null}
                onSelect={(targetId) => {
                  const target = active.find((category) => category.id === targetId);
                  if (target) {
                    confirmMerge(selected, target);
                  }
                }}
              />
            </>
          ) : null}
        </View>
      ) : null}

      <Text style={styles.label}>Nova categoria</Text>
      <TextInput
        style={styles.input}
        value={newLabel}
        onChangeText={setNewLabel}
        placeholder="Nome"
        accessibilityLabel="Nome da nova categoria"
      />
      <Button
        label="Adicionar categoria"
        onPress={() =>
          run(async () => {
            await repos.addCategory(newLabel);
            setNewLabel("");
            await reload();
            return "Categoria adicionada.";
          })
        }
      />

      <Text accessibilityRole="header" style={styles.title}>
        Seus dados
      </Text>
      <Button label="Exportar JSON" onPress={() => exportData("json")} />
      <Button label="Exportar CSV" onPress={() => exportData("csv")} />
      <Button label="Apagar todos os dados" onPress={confirmDelete} danger />

      {message ? (
        <Text accessibilityLiveRegion="polite" style={styles.message}>
          {message}
        </Text>
      ) : null}
      <Text style={styles.notice}>Os dados ficam somente neste aparelho.</Text>
    </ScrollView>
  );
}

function Button({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.button, danger ? styles.danger : null]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.sm },
  title: { fontSize: 20, fontWeight: "700", color: colors.text, marginTop: spacing.sm },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md, gap: spacing.sm },
  label: { color: colors.muted },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: spacing.sm,
    backgroundColor: colors.surface,
    color: colors.text,
  },
  button: { backgroundColor: colors.primary, borderRadius: 8, padding: spacing.md, alignItems: "center" },
  danger: { backgroundColor: "#B00020" },
  buttonText: { color: "#FFFFFF", fontWeight: "600" },
  message: { color: colors.text, fontWeight: "600" },
  notice: { fontSize: 13, color: colors.muted, marginTop: spacing.sm },
});
