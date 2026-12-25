import React, { useEffect, useState } from "react";
import { twMerge } from "tailwind-merge";
import { COLUMN_HEADER, COLUMN_KEY, COLUMN_VALUE, COLUMN_VALUE_ACTIVE } from "~/shared/ui/DataTable/columnHeaderLayout";

type Props = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  delayMs?: number;
  maxLength?: number;
};

export function TextColumnFilter({ label, placeholder, value, onChange, delayMs = 0, maxLength = 50 }: Props) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  const [sent, setSent] = useState(value);

  if (value !== seen) {
    setSeen(value);
    if (value !== sent) {
      setSent(value);
      setDraft(value);
    }
  }

  const wanted = draft.trim();

  useEffect(() => {
    if (wanted === sent) return;

    const timer = window.setTimeout(() => {
      setSent(wanted);
      onChange(wanted);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [wanted, sent, onChange, delayMs]);

  return (
    <label
      className={twMerge(
        COLUMN_HEADER,
        "cursor-text transition-colors focus-within:ring-2 focus-within:ring-inset focus-within:ring-indigo-500 hover:bg-gray-100 dark:hover:bg-gray-700/60",
      )}
    >
      <span className={COLUMN_KEY}>{label}</span>
      <input
        type="search"
        value={draft}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => setDraft(event.target.value)}
        className={twMerge(
          COLUMN_VALUE,
          COLUMN_VALUE_ACTIVE,
          "h-5 w-full border-0 bg-transparent p-0 placeholder:font-normal placeholder:text-gray-500 focus:outline-none focus:ring-0 pointer-coarse:text-base/5 dark:placeholder:text-gray-400",
        )}
      />
    </label>
  );
}
