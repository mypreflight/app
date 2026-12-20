import React, { type ReactNode, useId } from "react";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";

type Props = {
  label?: string;
  children: ReactNode;
};

const LIST = "flex flex-col gap-0.5";

export function SideMenuGroup({ label, children }: Props) {
  const labelId = useId();

  if (label === undefined) {
    return <ul className={LIST}>{children}</ul>;
  }

  return (
    <div>
      <h3 id={labelId}>
        <FieldLabel className="px-3 pb-1">{label}</FieldLabel>
      </h3>
      <ul aria-labelledby={labelId} className={LIST}>
        {children}
      </ul>
    </div>
  );
}
