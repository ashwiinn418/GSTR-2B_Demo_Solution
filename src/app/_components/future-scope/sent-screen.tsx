import { futureScope } from "@/content/future-scope";
import { at, PLAY } from "./motion";

const { title, bill, queueTitle, queue } = futureScope.sent;

export function SentScreen() {
  return (
    <div className="flex h-full flex-col items-center justify-center px-4 pb-10 text-center">
      <svg
        viewBox="0 0 64 64"
        className="size-16 fill-none stroke-ok"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {["M32 4a28 28 0 1 1 0 56a28 28 0 1 1 0-56", "M21 33l8 8 15-17"].map((d, i) => (
          <path
            key={d}
            d={d}
            pathLength="1"
            strokeDasharray="1"
            // The offset is just over 1 so the round cap leaves no dot before it draws.
            className={`transition-[stroke-dashoffset,opacity] opacity-0 [stroke-dashoffset:1] group-data-[active=true]/screen:opacity-100 group-data-[active=true]/screen:[stroke-dashoffset:0] ${PLAY} group-data-[active=true]/screen:duration-500`}
            style={at(300 + i * 400)}
          />
        ))}
      </svg>
      <p className="mt-6 text-xl leading-6 font-semibold text-balance">{title}</p>
      <p className="mt-2 text-muted tabular-nums">{bill}</p>
      <div
        className={`mt-8 w-full translate-y-3 rounded-xl border border-line p-4 text-left opacity-0 transition-[opacity,translate] group-data-[active=true]/screen:translate-y-0 group-data-[active=true]/screen:opacity-100 ${PLAY}`}
        style={at(1300)}
      >
        <p className="text-[13px] text-muted">{queueTitle}</p>
        <p className="mt-1 text-pretty">{queue}</p>
      </div>
    </div>
  );
}
