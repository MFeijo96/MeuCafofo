import { render, screen } from "@testing-library/react-native";

import Resumo from "../src/app/(tabs)/index";

describe("tela Resumo", () => {
  it("exibe o título e o aviso de dados fictícios", async () => {
    await render(<Resumo />);

    expect(screen.getByRole("header", { name: "Resumo do mês" })).toBeTruthy();
    expect(screen.getByText(/dados fictícios/)).toBeTruthy();
  });
});
