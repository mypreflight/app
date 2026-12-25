import React from "react";
import { EmptyRowIllustration } from "~/shared/ui/DataTable/EmptyRowIllustration";

type Props = {
  className?: string;
};

export function EmptyStandIllustration({ className }: Props) {
  return (
    <EmptyRowIllustration className={className}>
      <path d="M20 64h20v35H20z" fill="var(--wall)" />
      <path d="M16 60h28v5H16z" fill="var(--frame)" />
      <path d="M24 70h12v7H24z" fill="var(--ink)" />
      <path d="M27 85h7v14h-7z" fill="var(--frame)" />
      <path
        d="M50 60 57 37H66L77 57H146C160 57 170 63 170 70 170 76 162 78 150 78H76C62 78 53 72 50 60Z"
        fill="var(--behind)"
        stroke="var(--missing)"
        strokeWidth={2}
        strokeDasharray="5 4"
        strokeLinejoin="round"
      />
      <path
        d="M116 70 94 87h12l31-17"
        stroke="var(--missing)"
        strokeWidth={2}
        strokeDasharray="5 4"
        strokeLinejoin="round"
      />
      <path d="M150 64h9" stroke="var(--missing)" strokeWidth={2} strokeLinecap="round" />
      <path d="M88 65h48" stroke="var(--missing)" strokeWidth={2} strokeDasharray="2 5" strokeLinecap="round" />
      <path d="m80 99 4-11h3l4 11z" fill="var(--frame)" />
      <path d="M82.6 92h5.800l1 3h-7.800z" fill="var(--paper)" />
      <path d="m152 99 4-11h3l4 11z" fill="var(--frame)" />
      <path d="M154.6 92h5.800l1 3h-7.800z" fill="var(--paper)" />
      <path d="M180 99V50" stroke="var(--frame)" strokeWidth={3} strokeLinecap="round" />
      <path d="M168 34h24v20h-24z" fill="var(--frame)" />
      <path d="M174 41h12M174 47h8" stroke="var(--pale)" strokeWidth={2} strokeLinecap="round" />
    </EmptyRowIllustration>
  );
}
