"use client";

import { useState } from "react";

/** A button that asks once more in place before doing something that loses work. */
export function ConfirmButton({
  label,
  question,
  confirmLabel,
  onConfirm,
}: {
  label: string;
  question: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="btn" onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <div
      role="group"
      aria-label={question}
      className="flex flex-wrap items-center gap-2 text-sm"
    >
      <span>{question}</span>
      <button
        type="button"
        className="btn btn-strong"
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button type="button" autoFocus className="btn" onClick={() => setAsking(false)}>
        Cancel
      </button>
    </div>
  );
}
