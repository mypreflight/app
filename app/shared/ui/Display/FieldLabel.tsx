import React from "react";
import { twMerge } from "tailwind-merge";

type Props = {
  children: React.ReactNode;
  className?: string;
  id?: string;
};

export function FieldLabel({ children, className, id }: Props) {
  return (
    <span
      id={id}
      className={twMerge(
        "block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400",
        className,
      )}
    >
      {children}
    </span>
  );
}
