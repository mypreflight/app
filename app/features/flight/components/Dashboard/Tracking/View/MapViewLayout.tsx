import { type ReactNode, useId } from "react";
import { LuChevronsLeft, LuChevronsRight } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { useIsViewLeaving } from "~/features/flight/components/Dashboard/Tracking/View/viewLeaving";
import { useLocalStorage } from "~/shared/hooks/useLocalStorage";

const CARDS_SHOWN_KEY = "tracking-view-cards";

const MAP =
  "relative h-[clamp(18rem,48dvh,34rem)] min-w-0 shrink-0 overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 @[52rem]/view:h-auto @[52rem]/view:min-h-0 @[52rem]/view:flex-1 @[52rem]/view:shrink dark:border-gray-800 dark:bg-gray-950";

const CARDS =
  "grid w-full shrink-0 auto-rows-max grid-cols-1 content-start items-start gap-3 transition-opacity duration-200 @[40rem]/view:grid-cols-2 @[52rem]/view:w-[23rem] @[52rem]/view:grid-cols-1 @[52rem]/view:overflow-y-auto @[52rem]/view:[scrollbar-width:none] @[52rem]/view:data-[shown=false]:hidden";

const FOLD =
  "hidden w-7 shrink-0 cursor-pointer flex-col items-center gap-3 rounded-xl py-3 text-gray-500 transition-[color,background-color,opacity] hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 aria-[expanded=false]:bg-gray-100 aria-[expanded=false]:text-gray-700 @[52rem]/view:flex dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white dark:aria-[expanded=false]:bg-gray-800 dark:aria-[expanded=false]:text-gray-200";

type FoldProps = {
  cardsId: string;
  label: string;
  isShown: boolean;
  isHidden: boolean;
  onToggle: () => void;
};

/** The strip between the map and its cards: folds them away to give the map the whole width, and brings them back. */
function CardsFold({ cardsId, label, isShown, isHidden, onToggle }: FoldProps) {
  const Arrows = isShown ? LuChevronsRight : LuChevronsLeft;

  return (
    <button
      type="button"
      aria-expanded={isShown}
      aria-controls={cardsId}
      onClick={onToggle}
      className={twMerge(FOLD, isHidden && "opacity-0")}
    >
      <Arrows aria-hidden={true} className="size-4 shrink-0" />
      <span className="rotate-180 text-xs font-bold tracking-widest whitespace-nowrap uppercase [writing-mode:vertical-rl]">
        {label}
      </span>
    </button>
  );
}

type Props = {
  /** Names the cards on the strip that folds them, such as "Oceanic briefing". */
  label: string;
  map: ReactNode;
  /** The map comes first and its cards fade in after it. */
  isEntering?: boolean;
  children: ReactNode;
};

/** The map fills the outlet and the view's cards stand outside it, on the right; below it where there is no room. */
export function MapViewLayout({ label, map, isEntering = false, children }: Props) {
  const cardsId = useId();
  const isLeaving = useIsViewLeaving();
  const [isShown, setIsShown] = useLocalStorage(CARDS_SHOWN_KEY, true);

  return (
    <div data-map-outlet="" className="@container/view h-full">
      <div className="flex h-full min-h-0 flex-col gap-3 md:overflow-y-auto @[52rem]/view:flex-row @[52rem]/view:gap-1.5 @[52rem]/view:overflow-hidden">
        <div data-tracking-map="" className={MAP}>
          {map}
        </div>
        <CardsFold
          cardsId={cardsId}
          label={label}
          isShown={isShown}
          isHidden={isLeaving}
          onToggle={() => setIsShown((current) => !current)}
        />
        <aside
          id={cardsId}
          aria-label={label}
          data-shown={isShown}
          className={twMerge(CARDS, (isLeaving || isEntering) && "opacity-0")}
        >
          {children}
        </aside>
      </div>
    </div>
  );
}
