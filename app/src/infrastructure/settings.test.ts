import { describe, expect, it } from "vitest";
import { readSimplified, writeSimplified } from "./settings";

const memory = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
};

describe("the simplified playthrough setting", () => {
  it("is on until it is turned off, and remembers either way", () => {
    const storage = memory();
    expect(readSimplified(storage)).toBe(true);
    writeSimplified(false, storage);
    expect(readSimplified(storage)).toBe(false);
    writeSimplified(true, storage);
    expect(readSimplified(storage)).toBe(true);
  });

  it("keeps a change for the page when storage refuses to save it", () => {
    const refusing = {
      getItem: (): string | null => null,
      setItem: (): void => {
        throw new Error("denied");
      },
    };
    writeSimplified(false, refusing);
    expect(readSimplified(refusing)).toBe(false);
    writeSimplified(true, memory());
  });

  it("falls back to on when storage refuses", () => {
    const refusing = {
      getItem: (): string => {
        throw new Error("denied");
      },
    };
    expect(readSimplified(refusing)).toBe(true);
  });
});
