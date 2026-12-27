import { twMerge } from "tailwind-merge";

type ChoiceOption<V extends string> = {
  value: V;
  label: string;
};

type Props<V extends string> = {
  title: string;
  /** What a screen reader calls it, where the title alone would not say. */
  label?: string;
  value: V;
  options: ChoiceOption<V>[];
  onChange: (value: V) => void;
  className?: string;
};

/** One of a few, in the colours and the corners of the tiles. */
export function MapFilterChoice<V extends string>({
  title,
  label = title,
  value,
  options,
  onChange,
  className,
}: Props<V>) {
  return (
    <fieldset aria-label={label} className="flex min-w-0 flex-col gap-1.5">
      <p aria-hidden className={FILTER_LABEL}>
        {title}
      </p>
      <div className={twMerge("flex gap-1 rounded-2xl bg-gray-100 p-1 dark:bg-gray-800", className)}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-label={`${label}: ${option.label}`}
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className="h-8 flex-auto cursor-pointer rounded-xl px-1.5 text-xs font-semibold whitespace-nowrap text-gray-700 transition-colors duration-150 hover:bg-gray-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 aria-pressed:bg-indigo-100 aria-pressed:text-indigo-800 motion-reduce:transition-none dark:text-gray-200 dark:hover:bg-gray-700 dark:aria-pressed:bg-indigo-900/70 dark:aria-pressed:text-indigo-200"
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export const FILTER_LABEL = "mx-1.5 text-[0.8125rem]/4.5 font-semibold text-gray-600 dark:text-gray-400";
