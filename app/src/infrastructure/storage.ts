/* The browser's storage, which can be missing, refuse to be touched at all
 * (cookies blocked), or refuse a write (full, or a private window). None of
 * that may stop the game, so everything here answers instead of throwing. */

/** `localStorage`, or undefined where the browser will not give it. Reading the property is itself what throws when storage is blocked. */
export function browserStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}

/** One named text the browser keeps between visits. */
export interface Slot {
  /** What is kept, or null when nothing is or it cannot be read. */
  read(): string | null;
  /** Keep this text in place of what was there; null keeps nothing. */
  write(text: string | null): void;
}

export function slot(
  key: string,
  storage: () => Pick<Storage, "getItem" | "setItem" | "removeItem"> | undefined = browserStorage,
): Slot {
  return {
    read() {
      try {
        return storage()?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    write(text) {
      try {
        if (text === null) storage()?.removeItem(key);
        else storage()?.setItem(key, text);
      } catch {
        /* Not kept. Whatever was there before still is. */
      }
    },
  };
}

/** The run in progress, or the last one finished, until another is played. */
export const keptRunSlot = slot("nvu.run");

/** A run that could not be picked up, until the player discards it. */
export const lostRunSlot = slot("nvu.run.lost");
