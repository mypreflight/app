import { TextInput } from "flowbite-react";
import { type FormEvent, type ReactNode, type Ref, useRef } from "react";
import { LuChevronDown, LuChevronUp, LuSearch, LuX } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { Wordmark } from "~/shared/ui/Wordmark";

type Props = {
  panelRef: Ref<HTMLElement>;
  query: string;
  onQueryChange: (query: string) => void;
  onQuerySubmit: () => void;
  status: ReactNode;
  notice: ReactNode;
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  children: ReactNode;
};

export function LiveMapPanel({
  panelRef,
  query,
  onQueryChange,
  onQuerySubmit,
  status,
  notice,
  expanded,
  onExpandedChange,
  children,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const clear = () => {
    onQueryChange("");
    inputRef.current?.focus();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onQuerySubmit();
  };

  return (
    <aside
      ref={panelRef}
      aria-label="Live flights"
      className="absolute inset-x-2 bottom-2 z-20 flex max-h-[72dvh] flex-col overflow-hidden rounded-xl border border-gray-200 bg-white md:inset-x-auto md:top-4 md:bottom-4 md:left-4 md:max-h-none md:w-[344px] dark:border-gray-700 dark:bg-gray-900"
    >
      <div className="flex flex-col gap-3.5 border-b border-gray-200 px-4 pt-4 pb-3 dark:border-gray-700">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/"
            className="rounded text-xl leading-none text-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
            aria-label="MyPreflight"
          >
            <Wordmark />
          </Link>
          <div className="flex items-center gap-1">
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Live map</span>
            <button
              type="button"
              aria-expanded={expanded}
              aria-label={expanded ? "Hide the flight list" : "Show the flight list"}
              onClick={() => onExpandedChange(!expanded)}
              className="-mr-2 flex size-9 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-500 md:hidden dark:text-gray-300 dark:hover:bg-gray-800"
            >
              {expanded ? (
                <LuChevronDown aria-hidden className="size-5" />
              ) : (
                <LuChevronUp aria-hidden className="size-5" />
              )}
            </button>
          </div>
        </div>
        <search>
          <form onSubmit={submit} className="relative">
            <label htmlFor="live-map-search" className="sr-only">
              Search live flights and airports
            </label>
            <TextInput
              ref={inputRef}
              id="live-map-search"
              type="text"
              enterKeyHint="search"
              icon={LuSearch}
              className="[&_input]:pe-10"
              value={query}
              autoComplete="off"
              spellCheck={false}
              placeholder="Flight, airline, airport or flight ID"
              onChange={(event) => onQueryChange(event.target.value)}
              onFocus={() => onExpandedChange(true)}
            />
            {query !== "" && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={clear}
                className="absolute inset-y-0 right-1 my-auto flex size-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-gray-400 dark:hover:bg-gray-800"
              >
                <LuX aria-hidden className="size-4" />
              </button>
            )}
          </form>
        </search>
        {status !== null && (
          <div className="flex min-h-8 items-center gap-2 text-sm text-gray-600 dark:text-gray-300">{status}</div>
        )}
        {notice}
      </div>
      <div
        data-live-panel-scroll=""
        className={twMerge(
          "min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-1 pb-3",
          !expanded && "hidden md:block",
        )}
      >
        {children}
      </div>
    </aside>
  );
}
