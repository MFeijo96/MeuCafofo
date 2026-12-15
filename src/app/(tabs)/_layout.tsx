import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

import { colors } from "../../ui/theme";

const screens = [
  { name: "index", title: "Resumo", icon: "home" },
  { name: "despesas", title: "Despesas", icon: "receipt" },
  { name: "nova", title: "Nova", icon: "add-circle" },
  { name: "revisar", title: "Revisar", icon: "checkmark-done-circle" },
  { name: "mais", title: "Mais", icon: "ellipsis-horizontal-circle" },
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
      {screens.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size }) => (
              <Ionicons name={icon} color={color as string} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
