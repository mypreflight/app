import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { useLocation } from "react-router";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { RotationDetails } from "~/features/rotation/components/RotationDetails";
import { RotationStatus } from "~/features/rotation/model/rotation.model";
import {
  alanDoe,
  americanAirlines,
  fleetAirports,
  rotationFixture,
  SHUTTLE_ROTATION_ID,
} from "../../../fixtures/fleet";
import { withApi } from "../../../support/api";
import { dialogClosed, openedDialog } from "../../../support/modal";

const ROTATIONS_PAGE = `/operators/${americanAirlines.id}/rotations`;

const removed = fn(async () => {});
const removalRefused = fn(async () => {
  throw { statusCode: 409, message: "Only a draft rotation can be removed." };
});

function CurrentPage() {
  const { pathname } = useLocation();

  return <p className="sr-only">{pathname}</p>;
}

const withCurrentPage: Decorator = (Story) => (
  <>
    <Story />
    <CurrentPage />
  </>
);

async function openRemoval(canvasElement: HTMLElement) {
  const [removeRotation] = await within(canvasElement).findAllByRole("button", { name: "Remove" });
  await userEvent.click(removeRotation);

  return openedDialog(canvasElement, "Remove rotation");
}

const meta = {
  title: "Operations/Operators/Rotations/Remove rotation",
  component: RotationDetails,
  decorators: [withCurrentPage, withApi({ rotationService: { remove: removed } })],
  args: {
    initialRotation: rotationFixture(),
    airports: fleetAirports,
    operatorId: americanAirlines.id,
    operatorName: americanAirlines.shortName,
    pilotName: alanDoe.name,
  },
  argTypes: {
    initialRotation: { control: false },
    airports: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Remove under a draft rotation's route on its page, for Operations. Only a draft can be removed: once it is ready, it is its pilot's to fly. Removing it can't be undone, so the confirm is red and never takes ⌘↵. After removal the page goes back to the operator's rotations.",
      },
    },
  },
} satisfies Meta<typeof RotationDetails>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirming: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations remove the draft BOS-PHL-JFK-BOS rotation. The dialog names it, and once the API removes it the operator's rotations open.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openRemoval(canvasElement);
    await expect(dialog.getByText("BOS-PHL-JFK-BOS 2026-12-16")).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(removed).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Remove rotation" }));

    await waitFor(() => expect(removed).toHaveBeenCalledWith(SHUTTLE_ROTATION_ID));
    await expect(await within(canvasElement).findByText(ROTATIONS_PAGE)).toBeInTheDocument();
  },
};

export const KeepingTheRotation: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without removing." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openRemoval(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await dialogClosed(canvasElement);

    await openRemoval(canvasElement);
    await userEvent.keyboard("{Escape}");
    await dialogClosed(canvasElement);

    await expect(removed).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  decorators: [withApi({ rotationService: { remove: removalRefused } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API refused the removal, for example because the rotation was marked ready in another tab. A toast says why, and the dialog stays open on the rotation's page.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openRemoval(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: "Remove rotation" }));

    await waitFor(() => expect(removalRefused).toHaveBeenCalledWith(SHUTTLE_ROTATION_ID));
    await expect(dialog.getByRole("button", { name: "Remove rotation" })).toBeEnabled();
    await expect(within(canvasElement).queryByText(ROTATIONS_PAGE)).toBeNull();
  },
};

export const ReadyRotation: Story = {
  args: { initialRotation: rotationFixture({ status: RotationStatus.Ready }) },
  parameters: {
    docs: {
      description: {
        story: "A ready rotation is the pilot's to fly, so its page offers no Remove and the dialog can't be opened.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);

    await expect(await page.findByText("Ready")).toBeInTheDocument();
    await expect(page.queryByRole("button", { name: "Remove" })).toBeNull();
    await expect(page.queryByRole("button", { name: "Edit" })).toBeNull();
  },
};
