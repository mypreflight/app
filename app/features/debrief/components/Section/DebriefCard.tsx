import React from "react";
import { CardHeader } from "~/shared/ui/Layout/CardHeader";
import { Container } from "~/shared/ui/Layout/Container";

type Props = {
  title: string;
  aside?: string;
  children: React.ReactNode;
};

export function DebriefCard({ title, aside, children }: Props) {
  return (
    <Container
      padding="spacious"
      className="@container"
      header={
        <CardHeader
          title={title}
          actions={
            aside === undefined ? undefined : <span className="text-xs text-gray-500 dark:text-gray-400">{aside}</span>
          }
        />
      }
    >
      {children}
    </Container>
  );
}
