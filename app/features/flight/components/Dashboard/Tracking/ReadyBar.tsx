import { trackingViewLabel } from "~/features/flight/model/mapper/trackingView.mapper";
import type { TrackingView } from "~/features/flight/model/trackingView.model";

const ACTION =
  "h-8 cursor-pointer rounded-full px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 pointer-coarse:h-11";

type Props = {
  view: TrackingView;
  onOpen: () => void;
  onStay: () => void;
};

/** The flight has moved on while the pilot was busy with this view, so the page asks instead of moving. */
export function ReadyBar({ view, onOpen, onStay }: Props) {
  return (
    <div className="sticky top-[calc(4.5rem_+_env(safe-area-inset-top))] z-40 h-0 md:top-3">
      <div
        role="status"
        className="mx-auto flex w-fit max-w-full items-center gap-2 rounded-full border border-gray-200 bg-white py-1.5 ps-4 pe-1.5 shadow-lg animate-in fade-in slide-in-from-top-2 duration-200 motion-reduce:animate-none dark:border-gray-700 dark:bg-gray-900"
      >
        <p className="text-sm font-medium whitespace-nowrap text-gray-900 dark:text-white">
          {trackingViewLabel(view)} is ready
        </p>
        <button
          type="button"
          onClick={onOpen}
          className={`${ACTION} bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400`}
        >
          Open
        </button>
        <button
          type="button"
          onClick={onStay}
          className={`${ACTION} text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white`}
        >
          Stay here
        </button>
      </div>
    </div>
  );
}
