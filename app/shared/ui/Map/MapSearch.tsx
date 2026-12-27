import { type FormEvent, type ReactNode, useId, useRef, useState } from "react";
import { LuCheck, LuSearch, LuX } from "react-icons/lu";
import { twMerge } from "tailwind-merge";

export type MapSearchResult = {
  key: string;
  name: string;
  note: string | null;
  /** Whether the place can be chosen from its row, and whether it is the one chosen now. Left out, it can only be shown. */
  choice?: "open" | "chosen";
};

export type MapSearchGroup = {
  title: string;
  results: MapSearchResult[];
};

type Props = {
  label: string;
  placeholder: string;
  /** What answers to the text; asked with an empty text too, for what to offer before anything is typed. */
  find: (query: string) => MapSearchGroup[];
  onShow: (key: string, name: string) => void;
  onSelect?: (key: string, name: string) => void;
  onClear: () => void;
  /** Hangs under the capsule while the results are away, in the same card. */
  children?: ReactNode;
};

const CARD = "border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900";
const JOINED =
  "rounded-b-none border-b-transparent focus-within:border-gray-200 focus-within:border-b-transparent dark:border-b-transparent dark:focus-within:border-gray-700 dark:focus-within:border-b-transparent";

const ACTION =
  "h-8 shrink-0 cursor-pointer rounded-full border px-3 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 pointer-coarse:h-10";
/** Its area is the whole row, so a press anywhere but on Select shows the place. */
const SHOW =
  "border-gray-300 bg-white text-gray-900 after:absolute after:inset-0 after:rounded-2xl hover:border-gray-400 dark:border-gray-600 dark:bg-gray-900 dark:text-white dark:hover:border-gray-500";
const SELECT =
  "relative z-10 border-transparent bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400";

/** The search of MyPreflight Maps over any map: a capsule with its results hanging from it as one card. */
export function MapSearch({ label, placeholder, find, onShow, onSelect, onClear, children }: Props) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const search = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const groups = isOpen ? find(query).filter(({ results }) => results.length > 0) : [];
  const isUnanswered = isOpen && query.trim() !== "" && groups.length === 0;
  const hasFooter = !isOpen && children !== undefined && children !== null && children !== false;
  const hangs = groups.length > 0 || isUnanswered || hasFooter;
  const best = query.trim() === "" ? null : (groups[0]?.results[0] ?? null);

  const settle = (name: string) => {
    setQuery(name);
    setIsOpen(false);
    input.current?.blur();
  };
  const show = ({ key, name }: MapSearchResult) => {
    settle(name);
    onShow(key, name);
  };
  const select = ({ key, name }: MapSearchResult) => {
    settle(name);
    onSelect?.(key, name);
  };
  const clear = () => {
    setQuery("");
    onClear();
    input.current?.focus();
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (best !== null) show(best);
  };

  return (
    <search
      ref={search}
      className="block w-full"
      onBlur={(event) => {
        if (!search.current?.contains(event.relatedTarget)) setIsOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        setIsOpen(false);
        input.current?.blur();
      }}
    >
      <form
        onSubmit={submit}
        className={twMerge(
          CARD,
          "relative flex h-13 items-center rounded-[1.625rem] focus-within:border-gray-400 dark:focus-within:border-gray-500",
          hangs && JOINED,
        )}
      >
        <LuSearch aria-hidden className="ms-3.75 size-5.5 shrink-0 text-gray-600 dark:text-gray-400" />
        <input
          ref={input}
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
          }}
          aria-label={label}
          aria-controls={listId}
          placeholder={placeholder}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          className="h-full min-w-0 flex-1 border-0 bg-transparent ps-3.5 pe-3 text-base text-gray-900 placeholder:text-gray-600 focus:ring-0 focus:outline-none dark:text-white dark:placeholder:text-gray-400"
        />
        {query !== "" && (
          <button
            type="button"
            aria-label="Clear the search"
            onClick={clear}
            className="me-1 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <span className="flex size-5 items-center justify-center rounded-full bg-gray-500 text-white dark:bg-gray-400 dark:text-gray-900">
              <LuX aria-hidden className="size-3 stroke-3" />
            </span>
          </button>
        )}
      </form>
      {hangs && (
        <div id={listId} className={twMerge(CARD, "max-h-80 overflow-y-auto rounded-b-[1.75rem] border-t-0 p-2 pt-0")}>
          {groups.map(({ title, results }) => (
            <section key={title} aria-label={title}>
              <h2 className="px-3 pt-2 pb-1 text-[0.8125rem] font-semibold text-gray-600 dark:text-gray-400">
                {title}
              </h2>
              <ul>
                {results.map((result) => (
                  <li
                    key={result.key}
                    className={twMerge(
                      "relative flex min-h-11 items-center gap-2 rounded-2xl ps-3 pe-2 text-[0.9375rem] hover:bg-gray-100 dark:hover:bg-gray-800",
                      result === best && "bg-gray-100 dark:bg-gray-800",
                    )}
                  >
                    <span className="min-w-12 shrink-0 font-mono font-medium text-gray-900 dark:text-white">
                      {result.name}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-gray-500 dark:text-gray-400">
                      {result.note}
                    </span>
                    <button
                      type="button"
                      aria-label={`Show ${result.name} on the map`}
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => show(result)}
                      className={twMerge(ACTION, SHOW)}
                    >
                      Show
                    </button>
                    {result.choice === "open" && (
                      <button
                        type="button"
                        aria-label={`Select ${result.name}`}
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={() => select(result)}
                        className={twMerge(ACTION, SELECT)}
                      >
                        Select
                      </button>
                    )}
                    {result.choice === "chosen" && (
                      <span className="flex shrink-0 items-center gap-1 px-1 text-xs font-medium text-gray-700 dark:text-gray-200">
                        <LuCheck aria-hidden className="size-3.5" />
                        Selected
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {isUnanswered && (
            <p className="px-3 py-2 text-[0.9375rem] text-gray-600 dark:text-gray-400">
              Nothing here is called “{query.trim()}”.
            </p>
          )}
          {hasFooter && children}
        </div>
      )}
    </search>
  );
}
