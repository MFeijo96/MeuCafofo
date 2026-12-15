import { Tabs } from "expo-router";

import { colors } from "../../ui/theme";

const screens = [
  { name: "index", title: "Resumo" },
  { name: "despesas", title: "Despesas" },
  { name: "nova", title: "Nova" },
  { name: "revisar", title: "Revisar" },
  { name: "mais", title: "Mais" },
] as const;

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { color: colors.text },
      }}
    >
      {screens.map(({ name, title }) => (
        <Tabs.Screen key={name} name={name} options={{ title }} />
      ))}
    </Tabs>
  );
}
