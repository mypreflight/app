import React from "react";
import { EmptyRowIllustration } from "~/shared/ui/DataTable/EmptyRowIllustration";

type Props = {
  className?: string;
};

export function ReviewedClockIllustration({ className }: Props) {
  return (
    <EmptyRowIllustration className={className}>
      <circle cx={92} cy={56} r={40} fill="var(--frame)" />
      <circle cx={92} cy={56} r={33} fill="var(--paper)" />
      <path d="M92 28v5M92 79v5M64 56h5M115 56h5" stroke="var(--trim)" strokeWidth={3} strokeLinecap="round" />
      <path d="M92 38v18l13 8" stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={92} cy={56} r={3} fill="var(--ink)" />
      <path d="M74 92h36l5 7H69z" fill="var(--frame)" />
      <circle cx={128} cy={82} r={16} fill="var(--mark)" stroke="var(--behind)" strokeWidth={4} />
      <path
        d="m121 82 5 5 9-10"
        stroke="var(--behind)"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </EmptyRowIllustration>
  );
}
