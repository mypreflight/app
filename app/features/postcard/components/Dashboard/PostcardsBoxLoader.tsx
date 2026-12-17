import React from "react";
import { twMerge } from "tailwind-merge";
import { Container } from "~/shared/ui/Layout/Container";
import { TINTED_CARD, TINTED_FOOTER, TINTED_TITLE } from "~/shared/ui/Layout/tintedCardLayout";

const BLOCK = "rounded bg-gray-200 dark:bg-gray-700";

export function PostcardsBoxLoader() {
  return (
    <Container padding="spacious" className={twMerge(TINTED_CARD, "animate-pulse motion-reduce:animate-none")}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={TINTED_TITLE}>Postcards</h2>
        <div className={`h-3.5 w-20 ${BLOCK}`} />
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <div className="relative h-[216px] w-[172px] shrink-0">
          <div className={`absolute left-[30px] top-4 h-[176px] w-[132px] rotate-4 ${BLOCK}`} />
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <div className={`h-3.5 w-20 ${BLOCK}`} />
          <div className={`h-5 w-28 ${BLOCK}`} />
          <div className={`h-3.5 w-32 ${BLOCK}`} />
        </div>
      </div>
      <div className={TINTED_FOOTER}>
        <div className={`ms-auto h-4 w-24 ${BLOCK}`} />
      </div>
    </Container>
  );
}
