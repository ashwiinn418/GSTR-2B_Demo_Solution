import { futureScope } from "@/content/future-scope";
import { at, PLAY } from "./motion";

const { title, before, unsure, after } = futureScope.check;
const CHOOSE_AT = 1500;
const CONFIRM_AT = CHOOSE_AT + 250;

export function CheckScreen() {
  const swap = `transition-opacity ${PLAY}`;
  return (
    <div className="px-4 pt-5">
      <p className="text-xl font-semibold">{title}</p>
      <dl className="mt-3 divide-y divide-line">
        {before.map((field) => (
          <Field key={field.label} {...field} />
        ))}
        <div className="py-3">
          <dt className="text-[13px] leading-4 text-muted">{unsure.label}</dt>
          <dd>
            <p className="tabular-nums">{unsure.question}</p>
            <p className="mt-1.5 flex items-center gap-2 text-[13px]">
              <span
                className={`size-2 shrink-0 rounded-full bg-[#e59a1c] transition-colors group-data-[active=true]/screen:bg-ok ${PLAY}`}
                style={at(CONFIRM_AT)}
              />
              <span className="grid">
                <span
                  className={`col-start-1 row-start-1 text-review group-data-[active=true]/screen:opacity-0 ${swap}`}
                  style={at(CONFIRM_AT)}
                >
                  {unsure.status}
                </span>
                <span
                  className={`col-start-1 row-start-1 text-ok opacity-0 group-data-[active=true]/screen:opacity-100 ${swap}`}
                  style={at(CONFIRM_AT)}
                >
                  {unsure.confirmed}
                </span>
              </span>
            </p>
            <p className="mt-2.5 flex gap-2">
              <span
                className={`rounded-full border border-line px-4 py-1.5 transition-colors group-data-[active=true]/screen:border-ink group-data-[active=true]/screen:bg-ink group-data-[active=true]/screen:text-white ${PLAY}`}
                style={at(CHOOSE_AT)}
              >
                {unsure.chosen}
              </span>
              <span className="rounded-full border border-line px-4 py-1.5">
                {unsure.other}
              </span>
            </p>
          </dd>
        </div>
        {after.map((field) => (
          <Field key={field.label} {...field} />
        ))}
      </dl>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-3">
      <dt className="text-[13px] leading-4 text-muted">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
