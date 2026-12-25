import React from "react";
import { EmptyRowIllustration } from "~/shared/ui/DataTable/EmptyRowIllustration";

type Props = {
  className?: string;
};

export function EmptyHangarIllustration({ className }: Props) {
  return (
    <EmptyRowIllustration className={className}>
      <path d="M28 58Q100-2 172 58v41H28z" fill="var(--wall)" />
      <path d="M22 60Q100-10 178 60" stroke="var(--frame)" strokeWidth={6} strokeLinecap="round" />
      <path d="M46 60h108v39H46z" fill="var(--ink)" />
      <path d="M46 60h15v39H46zM139 60h15v39h-15z" fill="var(--trim)" />
      <path d="M51 60v39M56 60v39M144 60v39M149 60v39" stroke="var(--frame)" />
      <circle cx={100} cy={83} r={8} stroke="var(--missing)" strokeWidth={2} strokeDasharray="4 3" />
      <path
        d="M92 86 66 81M108 86l26-5M100 75V64M93 70h14"
        stroke="var(--missing)"
        strokeWidth={2}
        strokeDasharray="4 3"
        strokeLinecap="round"
      />
      <circle cx={82} cy={89} r={3.5} stroke="var(--missing)" strokeWidth={2} />
      <circle cx={118} cy={89} r={3.5} stroke="var(--missing)" strokeWidth={2} />
      <path d="M88 41h24v9H88z" fill="var(--frame)" />
    </EmptyRowIllustration>
  );
}
