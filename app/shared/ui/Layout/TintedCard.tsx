import React, { type ReactNode } from "react";
import { LuChevronRight } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { Container } from "~/shared/ui/Layout/Container";
import {
  TINTED_CARD,
  TINTED_FOOTER,
  TINTED_OPENER,
  TINTED_STILL,
  TINTED_TITLE,
} from "~/shared/ui/Layout/tintedCardLayout";

type TintedCardOpenerProps = {
  to: string;
  children: ReactNode;
};

export function TintedCardOpener({ to, children }: TintedCardOpenerProps) {
  return (
    <Link to={to} viewTransition className={TINTED_OPENER}>
      {children}
      <LuChevronRight className="size-3.5" aria-hidden={true} />
    </Link>
  );
}

type Props = {
  title: string;
  aside?: ReactNode;
  opener?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function TintedCard({ title, aside, opener, className, children }: Props) {
  return (
    <Container padding="spacious" className={twMerge(TINTED_CARD, opener === undefined && TINTED_STILL, className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={TINTED_TITLE}>{title}</h2>
        {aside}
      </div>
      {children}
      {opener !== undefined && <div className={TINTED_FOOTER}>{opener}</div>}
    </Container>
  );
}
