import React from "react";
import { EmptyRowIllustration } from "~/shared/ui/DataTable/EmptyRowIllustration";

type Props = {
  className?: string;
};

export function BlankLogbookIllustration({ className }: Props) {
  return (
    <EmptyRowIllustration className={className}>
      <path d="M30 40q35-10 68 3v56q-33-12-68-4z" fill="var(--frame)" />
      <path d="M170 40q-35-10-68 3v56q33-12 68-4z" fill="var(--frame)" />
      <path d="M35 33q34-8 65 6v54q-31-12-65-5z" fill="var(--paper)" stroke="var(--trim)" strokeWidth={1.5} />
      <path d="M165 33q-34-8-65 6v54q31-12 65-5z" fill="var(--paper)" stroke="var(--trim)" strokeWidth={1.5} />
      <path
        d="M44 44q24-4 46 4M44 55q24-4 46 4M44 66q24-4 46 4M44 77q24-4 46 4M156 44q-24-4-46 4M156 55q-24-4-46 4M156 66q-24-4-46 4M156 77q-24-4-46 4"
        stroke="var(--rule)"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <path d="M62 41.500v37M138 41.500v37" stroke="var(--rule)" strokeWidth={1.5} />
      <path d="m147 74 27-45 8 5-27 45-10 5z" fill="var(--mark)" />
      <path d="m174 29 3-5a4.6 4.6 0 0 1 8 5l-3 5z" fill="var(--frame)" />
      <path d="m147 74 8 5-10 5z" fill="var(--pale)" />
    </EmptyRowIllustration>
  );
}
