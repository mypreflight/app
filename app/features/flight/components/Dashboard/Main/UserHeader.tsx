import React from "react";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import type { User } from "~/features/user/model/user.model";
import type { ContainerClassProps } from "~/shared/ui/Layout/Container";

function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function UserHeader({ className }: ContainerClassProps) {
  const { user } = useAuth() as { user: User };

  const [name] = user.name.split(" ");
  const greeting = greetingForHour(new Date().getHours());

  return (
    <h1 className={twMerge("flex min-w-0 flex-col", className)}>
      <span className="text-sm font-medium text-gray-600 dark:text-gray-400">{greeting},</span>{" "}
      <span className="mt-1 truncate text-4xl font-bold tracking-tight text-gray-900 dark:text-white">{name}</span>
    </h1>
  );
}
