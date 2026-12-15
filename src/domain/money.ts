export const MAX_AMOUNT_CENTS = 99_999_999;

const GROUPED = /^\d{1,3}(\.\d{3})*(,\d{1,2})?$/;
const PLAIN = /^\d+(,\d{1,2})?$/;

// Converte notação brasileira ("1234,56" ou "1.234,56") em centavos inteiros.
export function parseBrl(input: string): number | null {
  const text = input.replace(/^R\$\s*/, "").trim();
  if (!GROUPED.test(text) && !PLAIN.test(text)) {
    return null;
  }
  const [whole, fraction = ""] = text.replace(/\./g, "").split(",");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return cents > 0 && cents <= MAX_AMOUNT_CENTS ? cents : null;
}

// Máscara de digitação: os dígitos entram da direita para a esquerda ("123456" -> "1.234,56").
export function maskBrl(input: string): string {
  const digits = input.replace(/\D/g, "").replace(/^0+/, "");
  if (!digits) {
    return "";
  }
  const cents = Math.min(Number(digits), MAX_AMOUNT_CENTS);
  return formatBrl(cents).replace("R$ ", "");
}

export function formatBrl(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const fraction = (abs % 100).toString().padStart(2, "0");
  return `${sign}R$ ${whole},${fraction}`;
}
