import { twMerge } from "tailwind-merge";
import type { LiveFlightOperator } from "~/features/live-map/model/liveMap.model";
import { operatorFinUrl } from "~/features/operator/components/OperatorFin";

type Props = {
  operator: LiveFlightOperator;
  alt: string;
  className?: string;
  codeClassName?: string;
};

export function LiveOperatorMark({ operator, alt, className, codeClassName }: Props) {
  const source = operatorFinUrl(operator.icaoCode) ?? operator.logoUrl;

  if (source) {
    return (
      <img
        src={source}
        alt={alt}
        loading="lazy"
        className={twMerge("max-h-full max-w-full object-contain", className)}
      />
    );
  }

  return (
    <span className={twMerge("font-mono text-sm font-bold text-gray-500 dark:text-gray-400", codeClassName)}>
      {operator.iataCode}
    </span>
  );
}
