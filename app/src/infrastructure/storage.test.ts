import { describe, expect, it } from "vitest";
import { slot } from "./storage";

const memory = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
};

const refuse = (): never => {
  throw new Error("denied");
};

describe("a slot in the browser's storage", () => {
  it("keeps one text until it is replaced or cleared", () => {
    const storage = memory();
    const kept = slot("kept", () => storage);
    expect(kept.read()).toBeNull();
    kept.write("one");
    kept.write("two");
    expect(slot("kept", () => storage).read()).toBe("two");
    expect(slot("other", () => storage).read()).toBeNull();
    kept.write(null);
    expect(kept.read()).toBeNull();
  });

  it("reads as empty, and drops what it is given, when storage is missing or refuses", () => {
    const missing = () => undefined;
    const refusing = () => ({ getItem: refuse, setItem: refuse, removeItem: refuse });
    for (const storage of [missing, refuse, refusing]) {
      const kept = slot("kept", storage);
      kept.write("one");
      kept.write(null);
      expect(kept.read()).toBeNull();
    }
  });
});
