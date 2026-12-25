import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { UseAuth } from "~/app-state/useAuth";
import { PlanFlightActions } from "~/features/flight/components/PlanFlightActions";
import { UserRole } from "~/features/user/model/user.model";
import { flightFixture } from "../../fixtures/flights";
import { pilotSession, rickDoe } from "../../fixtures/pilot";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";

const importFlightFromSimbrief = fn(async () => flightFixture());

const withSimbriefId: Decorator = (Story) => (
  <UseAuth.Provider value={pilotSession({ ...rickDoe, simbriefUserId: "123456" }, async () => {})}>
    <Story />
  </UseAuth.Provider>
);

const meta = {
  title: "Operations/Flight/Plan flight actions",
  component: PlanFlightActions,
  decorators: [withSimbriefId, withApi({ flightService: { importFlightFromSimbrief } })],
  beforeEach: () => {
    importFlightFromSimbrief.mockClear();
  },
  parameters: {
    docs: {
      description: {
        component:
          "The two ways to plan a flight, in the header of the Flight plans page. A plan with more passengers than the aircraft seats opens the import window, where the seats are decided on; without a SimBrief ID the import gives way to the setting for it.",
      },
    },
  },
} satisfies Meta<typeof PlanFlightActions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NoSimbriefId: Story = {
  decorators: [signedInAs(UserRole.Operations)],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: "Add your SimBrief ID" })).toHaveAttribute("href", "/me/account");
    await expect(canvas.getByRole("link", { name: "Create new" })).toHaveAttribute("href", "/flights/new");
  },
};

export const ImportsAPlan: Story = {
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Import from SimBrief" });
    await userEvent.click(button);
    await expect(importFlightFromSimbrief).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(button).toBeEnabled());
  },
};

export const MorePassengersThanSeats: Story = {
  play: async ({ canvas }) => {
    importFlightFromSimbrief.mockRejectedValueOnce({
      statusCode: 409,
      message: "The plan has more passengers than seats. Accept the plan to import it.",
    });
    await userEvent.click(canvas.getByRole("button", { name: "Import from SimBrief" }));
    await expect(await screen.findByRole("dialog")).toBeInTheDocument();
  },
};
