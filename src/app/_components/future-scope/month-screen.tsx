import { futureScope } from "@/content/future-scope";
import { at, PLAY } from "./motion";

const { title, sent, total, progress, listTitle, waiting, note } = futureScope.month;

export function MonthScreen() {
  return (
    <div className="flex h-full flex-col px-4 pt-5 pb-6">
      <p className="text-xl font-semibold">{title}</p>
      <p className="mt-3 tabular-nums">{progress}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-line">
        <div
          className={`h-full origin-left scale-x-0 rounded-full bg-ink transition-[scale] group-data-[active=true]/screen:scale-x-100 ${PLAY} group-data-[active=true]/screen:duration-700`}
          style={{ width: `${(sent / total) * 100}%`, ...at(300) }}
        />
      </div>
      <p className="mt-7 font-semibold">{listTitle}</p>
      <ul className="mt-1 divide-y divide-line">
        {waiting.map(({ bill, why }) => (
          <li key={bill} className="py-3">
            <p className="tabular-nums">{bill}</p>
            <p className="mt-0.5 text-[13px] text-muted">{why}</p>
          </li>
        ))}
      </ul>
      <p className="mt-auto text-[13px] text-muted">{note}</p>
    </div>
  );
}
