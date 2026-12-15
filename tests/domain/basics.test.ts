import { formatBrl, maskBrl, parseBrl } from "../../src/domain/money";
import { isValidIsoDate, normalizeText, previousMonth } from "../../src/domain/text";
import { validateExpenseInput } from "../../src/domain/validation";

describe("dinheiro", () => {
  it.each([
    ["1234,56", 123456],
    ["1.234,56", 123456],
    ["R$ 10", 1000],
    ["0,5", 50],
    ["999.999,99", 99999999],
  ])("converte %s em centavos", (input, cents) => {
    expect(parseBrl(input)).toBe(cents);
  });

  it.each(["", "0", "0,00", "-5", "1,234", "1.23,45", "1000000,00", "abc", "10.5"])(
    "rejeita %j",
    (input) => {
      expect(parseBrl(input)).toBeNull();
    },
  );

  it("formata centavos em BRL", () => {
    expect(formatBrl(123456)).toBe("R$ 1.234,56");
    expect(formatBrl(5)).toBe("R$ 0,05");
  });

  it.each([
    ["", ""],
    ["abc", ""],
    ["5", "0,05"],
    ["123456", "1.234,56"],
    ["1.234,567", "12.345,67"],
    ["99999999999", "999.999,99"],
  ])("aplica máscara em %j", (input, masked) => {
    expect(maskBrl(input)).toBe(masked);
  });
});

describe("texto e datas", () => {
  it("normaliza acentos, caixa e espaços", () => {
    expect(normalizeText("  Açougue   São  João ")).toBe("acougue sao joao");
    expect(normalizeText(null)).toBe("");
  });

  it("valida datas do calendário", () => {
    expect(isValidIsoDate("2024-02-29")).toBe(true);
    expect(isValidIsoDate("2023-02-29")).toBe(false);
    expect(isValidIsoDate("2024-13-01")).toBe(false);
  });

  it("calcula o mês anterior na virada do ano", () => {
    expect(previousMonth("2025-01")).toBe("2024-12");
    expect(previousMonth("2025-03")).toBe("2025-02");
  });
});

describe("validação de despesa", () => {
  const valid = {
    date: "2025-03-10",
    description: "  Mercado  ",
    amount: "1.234,56",
    paymentMethod: "debito",
    categoryId: null,
    recurring: false,
  };

  it("aceita entrada válida, aparando a descrição", () => {
    const result = validateExpenseInput(valid);
    expect(result).toEqual({
      ok: true,
      value: expect.objectContaining({ description: "Mercado", amountCents: 123456 }),
    });
  });

  it("reporta erros por campo", () => {
    const result = validateExpenseInput({
      ...valid,
      date: "2025-02-30",
      description: " ",
      amount: "0",
      paymentMethod: "pix",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(["amount", "date", "description", "paymentMethod"]);
    }
  });
});
