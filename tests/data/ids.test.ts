import { newId } from "../../src/data/ids";

describe("newId", () => {
  it("gera UUIDs únicos mesmo sem crypto.randomUUID (Hermes)", () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, "crypto");
    Object.defineProperty(globalThis, "crypto", { value: undefined, configurable: true });
    try {
      const ids = new Set([newId(), newId(), newId()]);
      expect(ids.size).toBe(3);
      for (const id of ids) {
        expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      }
    } finally {
      if (original) Object.defineProperty(globalThis, "crypto", original);
    }
  });
});
