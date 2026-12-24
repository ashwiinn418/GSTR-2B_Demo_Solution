import type { CSSProperties } from "react";

/**
 * Moves to the "active" look when its screen is shown. When the screen leaves, the reset
 * waits 300ms and is instant, so nobody sees it behind the crossfade.
 */
export const PLAY =
  "duration-0 delay-300 ease-out group-data-[active=true]/screen:duration-300 group-data-[active=true]/screen:delay-(--at)";

/** When to start, in ms after the screen appears. */
export const at = (ms: number) => ({ "--at": `${ms}ms` }) as CSSProperties;
