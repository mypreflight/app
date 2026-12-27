import { twMerge } from "tailwind-merge";
import { dateToIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

type Props = {
  at: Date;
  className?: string;
};

export function ZuluTime({ at, className }: Props) {
  return (
    <span className={twMerge("font-mono tabular-nums", className)}>
      {dateToIcaoTime(at)}
      <span className="ms-px text-[0.75em] font-normal text-gray-500 dark:text-gray-400">z</span>
    </span>
  );
}
