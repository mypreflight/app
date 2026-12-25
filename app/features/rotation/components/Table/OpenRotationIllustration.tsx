import React from "react";
import { EmptyRowIllustration } from "~/shared/ui/DataTable/EmptyRowIllustration";

type Props = {
  className?: string;
};

export function OpenRotationIllustration({ className }: Props) {
  return (
    <EmptyRowIllustration className={className}>
      <path
        d="M46 70C58 26 82 16 100 24M100 24c34-8 50 14 54 46M146 78C120 92 80 92 54 78"
        stroke="var(--missing)"
        strokeWidth={2}
        strokeDasharray="5 5"
        strokeLinecap="round"
      />
      <path d="M44 88c-8-9-13-14-13-21a13 13 0 0 1 26 0c0 7-5 12-13 21z" fill="var(--frame)" />
      <circle cx={44} cy={67} r={5} fill="var(--pale)" />
      <path d="M100 40c-8-9-13-14-13-21a13 13 0 0 1 26 0c0 7-5 12-13 21z" fill="var(--frame)" />
      <circle cx={100} cy={19} r={5} fill="var(--pale)" />
      <path d="M156 88c-8-9-13-14-13-21a13 13 0 0 1 26 0c0 7-5 12-13 21z" fill="var(--frame)" />
      <circle cx={156} cy={67} r={5} fill="var(--pale)" />
    </EmptyRowIllustration>
  );
}
