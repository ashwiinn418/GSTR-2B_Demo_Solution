"use client";

import { useEffect, useRef, useState } from "react";

const WORDS = [
  { text: "Match", pill: "bg-[#e6e8e6]", dot: "bg-ink" },
  { text: "Review", pill: "bg-review-bg", dot: "bg-[#e59a1c]" },
  { text: "Sign off", pill: "bg-ok-bg", dot: "bg-ok" },
];
const LAST = WORDS.length - 1;
const HOLD = 1400;

/**
 * Steps once through the three stages of the job and stops on the last, so nothing
 * keeps moving beside the text. Reduced motion goes straight to the last word.
 * The heading carries its own text for screen readers.
 */
export function WordPill() {
  const [index, setIndex] = useState(0);
  const [width, setWidth] = useState<number>();
  const words = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (index === LAST) return;
    const timer = setTimeout(() => setIndex(still ? LAST : index + 1), still ? 0 : HOLD);
    return () => clearTimeout(timer);
  }, [index]);

  useEffect(() => {
    // Also fires when the font loads or the heading changes size.
    const word = words.current[index]!;
    const observer = new ResizeObserver(() => setWidth(word.offsetWidth));
    observer.observe(word);
    return () => observer.disconnect();
  }, [index]);

  return (
    <span
      className={`inline-flex items-baseline gap-[0.22em] rounded-full py-[0.08em] pr-[0.38em] pl-[0.3em] align-baseline transition-colors duration-700 ease-settle motion-reduce:transition-none ${WORDS[index].pill}`}
    >
      <span
        className={`size-[0.3em] shrink-0 self-center rounded-full transition-colors duration-700 motion-reduce:transition-none ${WORDS[index].dot}`}
      />
      <span
        className="grid overflow-x-clip text-left transition-[width] duration-700 ease-settle motion-reduce:transition-none"
        style={{ width }}
      >
        {WORDS.map(({ text }, i) => (
          <span
            key={text}
            ref={(element) => {
              words.current[i] = element;
            }}
            className={`col-start-1 row-start-1 w-max pr-[0.06em] transition-[opacity,translate] duration-500 ease-settle motion-reduce:transition-none ${
              i === index
                ? ""
                : i < index
                  ? "-translate-y-1/4 opacity-0"
                  : "translate-y-1/4 opacity-0"
            }`}
          >
            {text}
          </span>
        ))}
      </span>
    </span>
  );
}
