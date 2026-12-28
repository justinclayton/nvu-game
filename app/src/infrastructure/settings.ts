/* Settings the browser keeps between visits. Storage can be missing or refuse
 * (private windows); the setting then lasts for this page only. */

import { browserStorage } from "./storage";

const SIMPLIFIED_KEY = "nvu.simplified";

let unsaved: boolean | null = null;

export function readSimplified(storage: Pick<Storage, "getItem"> | undefined = browserStorage()): boolean {
  if (unsaved !== null) return unsaved;
  try {
    return storage?.getItem(SIMPLIFIED_KEY) !== "off";
  } catch {
    return true;
  }
}

export function writeSimplified(
  on: boolean,
  storage: Pick<Storage, "setItem"> | undefined = browserStorage(),
): void {
  try {
    if (!storage) throw new Error("no storage");
    storage.setItem(SIMPLIFIED_KEY, on ? "on" : "off");
    unsaved = null;
  } catch {
    unsaved = on;
  }
}
