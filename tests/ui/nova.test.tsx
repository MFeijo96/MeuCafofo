import { render, screen, userEvent } from "@testing-library/react-native";

import Nova from "../../src/app/(tabs)/nova";
import { RepositoriesContext } from "../../src/data/DatabaseProvider";
import { migrate } from "../../src/data/migrations";
import { Repositories } from "../../src/data/repositories";
import { openTestDatabase } from "../data/testDatabase";

jest.mock("expo-router", () => ({
  useFocusEffect: (effect: () => void) => {
    const { useEffect } = jest.requireActual("react");
    useEffect(effect, [effect]);
  },
}));

describe("tela Nova", () => {
  it("valida, salva, limpa descrição e valor e mantém o restante", async () => {
    const db = openTestDatabase();
    await migrate(db);
    const repos = new Repositories(db);
    const user = userEvent.setup();

    await render(
      <RepositoriesContext.Provider value={repos}>
        <Nova />
      </RepositoriesContext.Provider>,
    );

    await user.press(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText(/descrição deve ter/)).toBeTruthy();
    expect(await repos.listExpenses()).toHaveLength(0);

    await user.type(screen.getByLabelText("Descrição"), "Farmácia Popular");
    await user.type(screen.getByLabelText("Valor"), "25,50");
    await user.press(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText("Despesa salva em Saúde.")).toBeTruthy();
    expect(screen.getByLabelText("Descrição").props.value).toBe("");
    expect(await repos.listExpenses()).toHaveLength(1);
  });
});
