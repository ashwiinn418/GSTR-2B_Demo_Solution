import { useSyncExternalStore } from "react";
import { EMPTY_STATE, type ReviewState } from "@/lib/review";
import { clearState, loadState, saveState, STORAGE_KEY } from "@/lib/storage";

interface Snapshot {
  state: ReviewState;
  /** False when the browser refused to save, so work would be lost on refresh. */
  saved: boolean;
}

const store = () => window.localStorage;
const listeners = new Set<() => void>();
let current: Snapshot | null = null;

function publish(next: Snapshot) {
  current = next;
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  // Another tab saved or reset (key is null when everything was cleared).
  if (event.key === STORAGE_KEY || event.key === null) {
    publish({ state: loadState(store), saved: true });
  }
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

const getSnapshot = () => (current ??= { state: loadState(store), saved: true });

/** Null while the page is server-rendered, because saved work is only in the browser. */
export const useReview = () => useSyncExternalStore(subscribe, getSnapshot, () => null);

export function update(change: (state: ReviewState) => ReviewState): ReviewState {
  const state = change(getSnapshot().state);
  publish({ state, saved: saveState(store, state) });
  return state;
}

export function resetReview() {
  publish({ state: EMPTY_STATE, saved: clearState(store) });
}
