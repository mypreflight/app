import React from "react";
import { EmptyRowIllustration } from "~/shared/ui/DataTable/EmptyRowIllustration";

type Props = {
  className?: string;
};

export function NoMatchIllustration({ className }: Props) {
  return (
    <EmptyRowIllustration className={className}>
      <rect x={28} y={22} width={120} height={20} rx={5} fill="var(--paper)" stroke="var(--rule)" strokeWidth={1.5} />
      <rect x={34} y={27} width={10} height={10} rx={2} fill="var(--rule)" />
      <path d="M52 32h28M92 32h18M122 32h16" stroke="var(--rule)" strokeWidth={3} strokeLinecap="round" />
      <rect x={28} y={46} width={120} height={20} rx={5} fill="var(--paper)" stroke="var(--rule)" strokeWidth={1.5} />
      <rect x={34} y={51} width={10} height={10} rx={2} fill="var(--rule)" />
      <path d="M52 56h28M92 56h18M122 56h16" stroke="var(--rule)" strokeWidth={3} strokeLinecap="round" />
      <rect x={28} y={70} width={120} height={20} rx={5} fill="var(--paper)" stroke="var(--rule)" strokeWidth={1.5} />
      <rect x={34} y={75} width={10} height={10} rx={2} fill="var(--rule)" />
      <path d="M52 80h28M92 80h18M122 80h16" stroke="var(--rule)" strokeWidth={3} strokeLinecap="round" />
      <circle cx={137} cy={58} r={25} fill="var(--behind)" stroke="var(--frame)" strokeWidth={6} />
      <path d="m156 77 21 21" stroke="var(--frame)" strokeWidth={9} strokeLinecap="round" />
      <path d="M127 58h20" stroke="var(--missing)" strokeWidth={3} strokeLinecap="round" strokeDasharray="1 6" />
    </EmptyRowIllustration>
  );
}
