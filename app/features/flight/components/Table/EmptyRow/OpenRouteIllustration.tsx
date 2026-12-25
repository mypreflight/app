import React from "react";
import { EmptyRowIllustration } from "~/shared/ui/DataTable/EmptyRowIllustration";

type Props = {
  className?: string;
};

export function OpenRouteIllustration({ className }: Props) {
  return (
    <EmptyRowIllustration className={className}>
      <path d="M30 60h12l3 39H27z" fill="var(--wall)" />
      <path d="M20 42h32l-4 14H24z" fill="var(--ink)" />
      <path d="M22 37h28l2 5H20z" fill="var(--frame)" />
      <path d="M22 56h28v4H22z" fill="var(--trim)" />
      <path d="M36 37V26" stroke="var(--frame)" strokeWidth={2} strokeLinecap="round" />
      <path d="M33 68h6M33 77h6M33 86h6" stroke="var(--trim)" strokeWidth={3} />
      <path d="M136 76h48v23h-48z" fill="var(--wall)" />
      <path d="M132 71h56v5h-56z" fill="var(--frame)" />
      <path d="M141 81h38v7h-38z" fill="var(--ink)" />
      <path d="M155 91h10v8h-10z" fill="var(--frame)" />
      <path
        d="M52 24C82-2 134 2 160 58"
        stroke="var(--missing)"
        strokeWidth={2}
        strokeDasharray="5 5"
        strokeLinecap="round"
      />
      <circle cx={160} cy={62} r={4} fill="var(--behind)" stroke="var(--missing)" strokeWidth={2} />
      <circle cx={49} cy={27} r={4} fill="var(--behind)" stroke="var(--missing)" strokeWidth={2} />
      <path d="M80 54a8 8 0 0 1 7-9 11 11 0 0 1 21 1 7 7 0 0 1 3 8z" fill="var(--pale)" />
      <path d="M106 34a5 5 0 0 1 5-6 8 8 0 0 1 14 1 5 5 0 0 1 2 5z" fill="var(--wall)" />
    </EmptyRowIllustration>
  );
}
