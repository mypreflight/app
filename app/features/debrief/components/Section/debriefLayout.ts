export const WIDE_DEBRIEF_PX = 960;

export const HEADED_DEBRIEF =
  "flex flex-col gap-3 [--debrief-header:4.25rem] [@container(max-height:43.99rem)]:[--debrief-header:3.5rem] [@container(min-height:52rem)]:[--debrief-header:5.75rem]";

export const DEBRIEF_HEADER = "@min-[60rem]/header:h-[calc(var(--debrief-header)-0.75rem)] @min-[60rem]/header:py-0";

export const DEBRIEF_PAGE = "@container flex flex-col gap-3";

export const PART_CARD =
  "gap-3 p-3 [@container(min-height:46rem)]:p-4 @min-[60rem]:h-[clamp(17.25rem,calc((100cqh-2.75rem-var(--debrief-header,0rem))/2),32rem)] @min-[60rem]:overflow-hidden";

export const PART_COLUMNS =
  "grid min-h-0 flex-1 gap-3 @min-[60rem]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]";

export const FIRST_COLUMN = "flex min-h-0 min-w-0 flex-col gap-3";
