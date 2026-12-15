import { render, screen } from "@testing-library/react-native";

import Resumo from "../../src/app/(tabs)/index";
import { RepositoriesContext } from "../../src/data/DatabaseProvider";
import { migrate } from "../../src/data/migrations";
import { Repositories } from "../../src/data/repositories";
import { createExpense } from "../../src/services/expenses";
import { todayIso } from "../../src/domain/text";
import { openTestDatabase } from "../data/testDatabase";

jest.mock("expo-router", () => ({
  useFocusEffect: (effect: () => void | (() => void)) => {
    const { useEffect } = jest.requireActual("react");
    useEffect(effect, [effect]);
  },
}));

async function renderWith(repos: Repositories) {
  await render(
    <RepositoriesContext.Provider value={repos}>
      <Resumo />
    </RepositoriesContext.Provider>,
  );
}

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  return new Repositories(db);
}

describe("tela Resumo", () => {
  it("mostra o estado vazio e o aviso de dados fictícios", async () => {
    await renderWith(await setup());

    expect(await screen.findByText(/Sem despesas neste mês/)).toBeTruthy();
    expect(screen.getByText(/dados fictícios/)).toBeTruthy();
  });

  it("mostra total, categorias e insights do mês atual", async () => {
    const repos = await setup();
    await createExpense(repos, {
      date: todayIso(),
      description: "Farmácia",
      amount: "100,00",
      paymentMethod: "debito",
      categoryId: null,
      recurring: false,
    });
    await renderWith(repos);

    expect(await screen.findByText(/Saúde foi a maior categoria/)).toBeTruthy();
    expect(screen.getByText("1 despesa")).toBeTruthy();
  });
});
