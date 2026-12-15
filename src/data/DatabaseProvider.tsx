import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { openExpoDatabase } from "./expoDatabase";
import { migrate } from "./migrations";
import { Repositories } from "./repositories";
import { colors, spacing } from "../ui/theme";

export const RepositoriesContext = createContext<Repositories | null>(null);

export function useRepositories(): Repositories {
  const repos = useContext(RepositoriesContext);
  if (!repos) {
    throw new Error("useRepositories deve ser usado dentro de DatabaseProvider.");
  }
  return repos;
}

export function DatabaseProvider({ children }: { children: ReactNode }) {
  const [repos, setRepos] = useState<Repositories | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const db = await openExpoDatabase();
        await migrate(db);
        if (!cancelled) {
          setRepos(new Repositories(db));
        }
      } catch {
        if (!cancelled) {
          setFailed(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) {
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: spacing.lg }}>
        <Text style={{ color: colors.text }}>Não foi possível abrir os dados do aplicativo.</Text>
      </View>
    );
  }
  if (!repos) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  return <RepositoriesContext.Provider value={repos}>{children}</RepositoriesContext.Provider>;
}
