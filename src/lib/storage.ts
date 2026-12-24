import { EMPTY_STATE, type ReviewState } from "./review";

export const STORAGE_KEY = "itc-signoff:v1";

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** `store` is a function because merely touching localStorage can throw. */
export function loadState(store: () => Store): ReviewState {
  try {
    const saved: unknown = JSON.parse(store().getItem(STORAGE_KEY) ?? "null");
    if (
      isObject(saved) &&
      saved.version === 1 &&
      typeof saved.reviewer === "string" &&
      typeof saved.month === "string" &&
      isObject(saved.decisions) &&
      Array.isArray(saved.log)
    ) {
      return { ...EMPTY_STATE, ...saved } as ReviewState;
    }
  } catch {
    // Unreadable or blocked storage: start fresh.
  }
  return EMPTY_STATE;
}

/** Returns false when the browser refused, for example because storage is full. */
export function saveState(store: () => Store, state: ReviewState): boolean {
  try {
    store().setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState(store: () => Store): boolean {
  try {
    store().removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
