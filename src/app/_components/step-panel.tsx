"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";

const BEFORE = 600; // Long enough to see the starting point.
const REST = 2000; // Cooldown on the finished drawing.
const FADE = 250;

const LoopContext = createContext({ paused: false, toggle: () => {} });

/** Lets one button pause every panel. */
export function StepLoops({ children }: { children: React.ReactNode }) {
  const [paused, setPaused] = useState(false);
  return (
    <LoopContext value={{ paused, toggle: () => setPaused(!paused) }}>{children}</LoopContext>
  );
}

/** Motion that repeats beside text needs a way to stop it (WCAG 2.2.2). */
export function PauseLoops() {
  const { paused, toggle } = useContext(LoopContext);
  return (
    <button type="button" className="btn motion-reduce:hidden" onClick={toggle}>
      {paused ? "Play animations" : "Pause animations"}
    </button>
  );
}

/**
 * Loops its contents from "before" to "after" while on screen, resting on the finished
 * drawing each time. Children style the start with group-data-[state=before]: classes.
 *
 * The finished state is what the server renders, so it is also what shows without
 * JavaScript, under reduced motion, or while paused.
 */
export function StepPanel({
  label,
  duration,
  children,
}: {
  label: string;
  /** How long the children take to finish moving, in ms. */
  duration: number;
  children: React.ReactNode;
}) {
  const { paused } = useContext(LoopContext);
  const [step, setStep] = useState<"before" | "play" | "fade">("before");
  /** Null until we know motion is allowed. */
  const [visible, setVisible] = useState<boolean | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const running = visible === true && !paused;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        // Always start from the beginning when it comes into view.
        if (entry.isIntersecting) setStep("before");
      },
      { threshold: 0.6 },
    );
    observer.observe(panel.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const [next, wait] = {
      before: ["play", BEFORE],
      play: ["fade", duration + REST],
      fade: ["before", FADE],
    }[step] as ["before" | "play" | "fade", number];
    const timer = setTimeout(() => setStep(next), wait);
    return () => clearTimeout(timer);
  }, [running, step, duration]);

  const atStart = !paused && (visible === false || (running && step === "before"));

  return (
    <div
      ref={panel}
      data-state={atStart ? "before" : "after"}
      role="group"
      aria-label={label}
      className="group self-start overflow-hidden rounded-2xl bg-tint px-4 py-6 sm:px-8 sm:py-8"
    >
      {/* Fades out before jumping back, so the loop never appears to run in reverse. */}
      <div
        className={`transition-opacity ${running && step === "fade" ? "opacity-0" : ""}`}
        style={{ transitionDuration: `${FADE}ms` }}
      >
        {children}
      </div>
    </div>
  );
}
