import type { IconBaseProps } from "react-icons";
import { PiAirplaneTaxiing } from "react-icons/pi";

/** Rolling on its wheels; drawn a little larger and bolder to sit level with the Lucide icons beside it. */
export function TaxiOutIcon({ size = 18, ...props }: IconBaseProps) {
  return (
    <PiAirplaneTaxiing
      size={Number(size) + 2}
      style={{ margin: -1, strokeWidth: 5, stroke: "currentColor" }}
      {...props}
    />
  );
}

/** From above, nose in at the stand's stop line. */
export function TaxiInIcon({ size = 18, className }: IconBaseProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={true}
    >
      <path d="M5 2h14" />
      <path d="M12 6c-1.1 0-1.7 1.1-1.7 2.4v2.9L3.5 15v2l6.8-1.7v3.4L8.2 20.4V22l3.8-1 3.8 1v-1.6l-2.1-1.7v-3.4l6.8 1.7v-2l-6.8-3.7V8.4C13.7 7.1 13.1 6 12 6Z" />
    </svg>
  );
}
