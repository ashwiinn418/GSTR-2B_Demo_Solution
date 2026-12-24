"use client";

import { useEffect, useRef, useState } from "react";
import { futureScope } from "@/content/future-scope";
import { CaptureScreen } from "./capture-screen";
import { CheckScreen } from "./check-screen";
import { MonthScreen } from "./month-screen";
import { PhoneFrame } from "./phone-frame";
import { SentScreen } from "./sent-screen";

const { tag, headline, paragraph, screens, tabsLabel } = futureScope;
const VIEWS = [CaptureScreen, CheckScreen, MonthScreen, SentScreen];
const ADVANCE = 4000;
const tabId = (i: number) => `concept-tab-${screens[i].id}`;

export function FutureScope() {
  return (
    <section aria-labelledby="concept-heading" className="dots">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <PhoneTour
          intro={
            <>
              <p className="pill bg-tint text-muted">{tag}</p>
              <h2
                id="concept-heading"
                className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-4xl"
              >
                {headline}
              </h2>
              <p className="mt-4 max-w-[44ch] text-pretty">{paragraph}</p>
            </>
          }
        />
        <StillPhones />
      </div>
    </section>
  );
}

function PhoneTour({ intro }: { intro: React.ReactNode }) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  /** Picking a screen ends the slideshow, which also gives touch users a way to stop it. */
  const [picked, setPicked] = useState(false);
  /** Null until the browser reports it. Always false when hidden by reduced motion. */
  const [inView, setInView] = useState<boolean | null>(null);
  const phone = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const advancing = inView === true && !hovered && !focused && !picked;

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.5,
    });
    observer.observe(phone.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!advancing) return;
    const timer = setTimeout(() => setIndex((index + 1) % screens.length), ADVANCE);
    return () => clearTimeout(timer);
  }, [advancing, index]);

  function pick(i: number) {
    setIndex(i);
    setPicked(true);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const last = screens.length - 1;
    const target = {
      ArrowDown: index === last ? 0 : index + 1,
      ArrowRight: index === last ? 0 : index + 1,
      ArrowUp: index === 0 ? last : index - 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    pick(target);
    tabs.current[target]?.focus();
  }

  return (
    <div className="grid gap-x-16 gap-y-10 md:grid-cols-[minmax(0,1fr)_auto] md:grid-rows-[1fr_auto_auto_1fr] md:gap-y-0 lg:pr-16">
      <div className="md:row-start-2">{intro}</div>

      <div
        className="contents motion-reduce:hidden"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <div className="order-last md:order-none md:row-start-3 md:mt-8">
          {/* On phones the tabs are dots, so the current caption is shown here. */}
          <p aria-hidden="true" className="mb-3 text-center font-medium md:hidden">
            {screens[index].caption}
          </p>
          <div
            role="tablist"
            aria-label={tabsLabel}
            onKeyDown={onKeyDown}
            className="flex justify-center gap-2 md:max-w-[44ch] md:flex-col md:gap-0"
          >
            {screens.map(({ id, caption }, i) => {
              const selected = i === index;
              return (
                <button
                  key={id}
                  ref={(element) => {
                    tabs.current[i] = element;
                  }}
                  type="button"
                  role="tab"
                  id={tabId(i)}
                  aria-label={caption}
                  aria-selected={selected}
                  aria-controls="concept-phone"
                  tabIndex={selected ? 0 : -1}
                  onClick={() => pick(i)}
                  className={`flex size-11 cursor-pointer items-center justify-center rounded-full border text-sm font-medium tabular-nums transition-colors duration-300 hover:text-ink md:h-auto md:min-h-11 md:w-full md:justify-start md:rounded-none md:border-0 md:border-l md:py-2.5 md:pl-4 md:text-left md:text-base ${
                    selected
                      ? "border-ink bg-ink text-white hover:text-white md:bg-transparent md:text-ink md:hover:text-ink"
                      : "border-line bg-white text-muted md:bg-transparent"
                  }`}
                >
                  <span className="md:hidden">{i + 1}</span>
                  <span className="hidden md:inline">{caption}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          ref={phone}
          id="concept-phone"
          role="tabpanel"
          aria-labelledby={tabId(index)}
          tabIndex={0}
          className="mx-auto mb-5 rounded-[44px] outline-offset-4 md:col-start-2 md:row-span-4 md:row-start-1"
        >
          <PhoneFrame>
            {screens.map(({ id, label }, i) => {
              const View = VIEWS[i];
              const shown = i === index;
              return (
                <div
                  key={id}
                  role="img"
                  aria-label={label}
                  aria-hidden={!shown}
                  data-active={shown && inView !== false}
                  // The new screen fades in over the old one, which stays solid until it is
                  // covered. Fading both would show two lots of text at once.
                  className={`group/screen absolute inset-0 bg-white transition-[opacity,translate] ease-out ${
                    shown
                      ? "z-10 duration-300"
                      : `opacity-0 delay-300 duration-0 ${i < index ? "-translate-x-3" : "translate-x-3"}`
                  }`}
                >
                  <View />
                </div>
              );
            })}
          </PhoneFrame>
        </div>
      </div>
    </div>
  );
}

/** Reduced motion: all four finished screens side by side, each with its caption. */
function StillPhones() {
  return (
    <div
      role="region"
      aria-label={tabsLabel}
      tabIndex={0}
      className="-mx-4 mt-12 hidden overflow-x-auto px-4 pb-2 motion-reduce:block sm:-mx-6 sm:px-6"
    >
      <ol className="flex w-max gap-10 lg:w-full lg:justify-between lg:gap-6">
        {screens.map(({ id, caption, label }, i) => {
          const View = VIEWS[i];
          return (
            <li key={id} className="w-[180px]">
              <div role="img" aria-label={label} className="h-[396px]">
                <div className="w-[300px] origin-top-left scale-60">
                  <PhoneFrame>
                    <div data-active="true" className="group/screen absolute inset-0">
                      <View />
                    </div>
                  </PhoneFrame>
                </div>
              </div>
              <p className="text-sm text-pretty">{caption}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
