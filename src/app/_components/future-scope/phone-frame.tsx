import { futureScope } from "@/content/future-scope";

const { phone } = futureScope;

/** A generic 300 × 620 phone. `children` fill the area under the status bar and header. */
export function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative h-[620px] w-[300px]">
      <div
        aria-hidden="true"
        className="absolute inset-x-6 -bottom-5 h-6 rounded-[50%] bg-ink/10 blur-md"
      />
      <div className="relative size-full rounded-[44px] bg-[#111312] p-2.5 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.25)]">
        <div className="relative flex size-full flex-col overflow-hidden rounded-[34px] bg-white text-left text-[15px] leading-5 text-ink">
          <div
            aria-hidden="true"
            className="absolute top-2.5 left-1/2 h-5 w-[76px] -translate-x-1/2 rounded-full bg-[#111312]"
          />
          <div
            aria-hidden="true"
            className="flex h-10 shrink-0 items-center justify-between px-6 text-[13px] font-semibold tabular-nums"
          >
            {phone.time}
            <span className="flex items-end gap-0.5">
              <span className="h-1 w-[3px] rounded-xs bg-muted" />
              <span className="h-1.5 w-[3px] rounded-xs bg-muted" />
              <span className="h-2 w-[3px] rounded-xs bg-muted" />
              <span className="mr-1 h-2.5 w-[3px] rounded-xs bg-muted" />
              <span className="h-2.5 w-5 rounded-xs bg-muted" />
            </span>
          </div>
          <div aria-hidden="true" className="shrink-0 border-b border-line px-4 pt-1.5 pb-2.5">
            <p className="font-semibold">{phone.client}</p>
            <p className="text-[13px] text-muted">{phone.filingWith}</p>
          </div>
          <div className="relative grow">{children}</div>
        </div>
      </div>
    </div>
  );
}
