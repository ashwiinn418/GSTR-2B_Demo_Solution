import { futureScope } from "@/content/future-scope";
import { at, PLAY } from "./motion";

const { reading, fields, button, bill } = futureScope.capture;

/** Boxes drawn round each field, in the order they are detected. */
const FOUND = [
  { x: 14, y: 31, width: 122, height: 15 },
  { x: 14, y: 56, width: 66, height: 15 },
  { x: 128, y: 56, width: 62, height: 15 },
  { x: 128, y: 146, width: 62, height: 17 },
];
const FIRST_BOX = 400;
const READ_AT = 1300;

export function CaptureScreen() {
  return (
    <div className="flex h-full flex-col bg-tint">
      <div className="flex grow items-center justify-center">
        <Bill />
      </div>
      <div className="rounded-t-2xl border-t border-line bg-white px-4 pt-4 pb-5">
        <div className="relative">
          <p
            className={`absolute inset-0 text-muted transition-opacity group-data-[active=true]/screen:opacity-0 ${PLAY}`}
            style={at(READ_AT)}
          >
            {reading}
          </p>
          <dl
            className={`space-y-2 opacity-0 transition-opacity group-data-[active=true]/screen:opacity-100 ${PLAY}`}
            style={at(READ_AT + 200)}
          >
            {fields.map(({ label, value }) => (
              <div key={label}>
                <dt className="text-[13px] leading-4 text-muted">{label}</dt>
                <dd className="tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="mt-4 flex h-12 items-center justify-center rounded-xl bg-ink font-semibold text-white">
          {button}
        </p>
      </div>
    </div>
  );
}

function Bill() {
  return (
    <svg viewBox="0 0 204 176" className="w-[218px] -rotate-2" fontSize="9">
      <rect
        x="0.5"
        y="0.5"
        width="203"
        height="175"
        rx="3"
        className="fill-[#fcfbf7] stroke-line"
      />
      <g className="fill-ink">
        <text x="17" y="22" fontSize="11" fontWeight="600">
          {bill.supplier}
        </text>
        <text x="17" y="42">
          {bill.gstin}
        </text>
        <text x="17" y="67">
          {bill.invoiceNo}
        </text>
        <text x="187" y="67" textAnchor="end">
          {bill.date}
        </text>
        <text x="187" y="158" textAnchor="end" fontSize="10" fontWeight="600">
          {bill.total}
        </text>
      </g>
      <g className="stroke-line" strokeWidth="1">
        {[80, 98, 116, 134].map((y) => (
          <path key={y} d={`M17 ${y}H187`} />
        ))}
      </g>
      <g className="stroke-muted/40" strokeWidth="3" strokeLinecap="round">
        {[
          [89, 74, 176],
          [107, 92, 172],
          [125, 62, 178],
        ].map(([y, end, amount]) => (
          <path key={y} d={`M19 ${y}H${end}M${amount - 24} ${y}H184`} />
        ))}
        <path d="M19 154H48" />
      </g>
      {FOUND.map((box, i) => (
        <rect
          key={i}
          {...box}
          rx="2"
          pathLength="1"
          strokeDasharray="1"
          strokeWidth="1.2"
          className={`fill-none stroke-ink transition-[stroke-dashoffset] [stroke-dashoffset:1] group-data-[active=true]/screen:[stroke-dashoffset:0] ${PLAY}`}
          style={at(FIRST_BOX + i * 120)}
        />
      ))}
    </svg>
  );
}
