import type { Decorator } from "@storybook/react-vite";
import React from "react";
import { type AuthContextType, UseAuth } from "~/app-state/useAuth";
import { type User, UserRole } from "~/features/user/model/user.model";

const NAMES: Record<UserRole, { name: string; email: string }> = {
  [UserRole.CabinCrew]: { name: "Rick Doe", email: "cabin-crew@example.com" },
  [UserRole.Operations]: { name: "Alice Doe", email: "operations@example.com" },
  [UserRole.Admin]: { name: "Admin Doe", email: "admin@example.com" },
};

export function signedInAs(
  role: UserRole,
  id = "e0370973-b095-4180-8bf0-ab96e224bcd2",
  currentFlightId: string | null = null,
): Decorator {
  const value = { user: { id, role, currentFlightId, ...NAMES[role] } as User, isLoading: false } as AuthContextType;

  return (Story) => (
    <UseAuth.Provider value={value}>
      <Story />
    </UseAuth.Provider>
  );
}
