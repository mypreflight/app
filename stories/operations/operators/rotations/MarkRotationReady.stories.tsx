import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { RotationDetails } from "~/features/rotation/components/RotationDetails";
import { RotationStatus } from "~/features/rotation/model/rotation.model";
import {
  alanDoe,
  americanAirlines,
  fleetAirports,
  rotationFixture,
  SHUTTLE_ROTATION_ID,
  shuttleLegs,
} from "../../../fixtures/fleet";
import { withApi } from "../../../support/api";
import { dialogClosed, openedDialog } from "../../../support/modal";

const markedReady = fn(async () => rotationFixture({ status: RotationStatus.Ready }));
const markingRefused = fn(async () => {
  throw { statusCode: 409, message: "Legs must form a continuous chain." };
});
const reloaded = fn(async () => rotationFixture());

async function openMarkReady(canvasElement: HTMLElement) {
  await userEvent.click(await within(canvasElement).findByRole("button", { name: "Mark ready" }));

  return openedDialog(canvasElement, "Mark rotation ready");
}

const meta = {
  title: "Operations/Operators/Rotations/Mark rotation ready",
  component: RotationDetails,
  decorators: [withApi({ rotationService: { markReady: markedReady, fetchById: reloaded } })],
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
          "Opens from Mark ready under a draft rotation's route on its page, for Operations. The button only works once the draft has at least two legs that form a continuous chain: each leg departs where the previous one arrived, after it arrived. Marking it ready hands the rotation to its pilot and freezes its legs, so the dialog says so before it does.",
      },
    },
  },
} satisfies Meta<typeof RotationDetails>;

export default meta;

type Story = StoryObj<typeof meta>;

export const MarkingReady: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The draft BOS-PHL-JFK-BOS rotation has three chained legs. Once the API marks it ready, the dialog closes and the page shows it as Ready, with nothing left to edit.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openMarkReady(canvasElement);
    await expect(dialog.getByText("BOS-PHL-JFK-BOS 2026-12-16")).toBeInTheDocument();
    await expect(dialog.getByText(/Its legs can no longer be edited afterwards\./)).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: "Mark ready" }));

    await waitFor(() => expect(markedReady).toHaveBeenCalledWith(SHUTTLE_ROTATION_ID));
    await dialogClosed(canvasElement);

    const page = within(canvasElement);
    await expect(page.getByText("Ready")).toBeInTheDocument();
    await expect(page.queryByRole("button", { name: "Mark ready" })).toBeNull();
    await expect(page.queryByRole("button", { name: "Edit" })).toBeNull();
  },
};

export const MarkingReadyWithTheKeyboard: Story = {
  parameters: {
    docs: { description: { story: "A routine confirm, so ⌘↵ (Ctrl↵ off Apple devices) marks it ready too." } },
  },
  play: async ({ canvasElement }) => {
    await openMarkReady(canvasElement);
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(markedReady).toHaveBeenCalledWith(SHUTTLE_ROTATION_ID));
  },
};

export const KeepingItADraft: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations want to change a leg first: Cancel and Escape both close it and it stays a draft.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openMarkReady(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await dialogClosed(canvasElement);

    await openMarkReady(canvasElement);
    await userEvent.keyboard("{Escape}");
    await dialogClosed(canvasElement);

    await expect(markedReady).not.toHaveBeenCalled();
    await expect(within(canvasElement).getByText("Draft")).toBeInTheDocument();
  },
};

export const Refused: Story = {
  decorators: [withApi({ rotationService: { markReady: markingRefused, fetchById: reloaded } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API refused, because a leg changed in another tab. The page reloads the rotation, a toast says why, and the dialog stays open on the draft.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openMarkReady(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: "Mark ready" }));

    await waitFor(() => expect(reloaded).toHaveBeenCalledWith(SHUTTLE_ROTATION_ID));
    await expect(markingRefused).toHaveBeenCalledWith(SHUTTLE_ROTATION_ID);
    await expect(dialog.getByRole("button", { name: "Mark ready" })).toBeEnabled();
  },
};

export const OneLeg: Story = {
  args: { initialRotation: rotationFixture({ legs: shuttleLegs.slice(0, 1) }) },
  parameters: {
    docs: {
      description: {
        story: "A draft with a single leg is no rotation yet, so Mark ready can't be pressed and the page says why.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);

    await expect(await page.findByRole("button", { name: "Mark ready" })).toBeDisabled();
    await expect(page.getByText("Add at least two legs to mark this rotation ready.")).toBeInTheDocument();
  },
};

export const BrokenChain: Story = {
  args: { initialRotation: rotationFixture({ legs: [shuttleLegs[0], shuttleLegs[2]] }) },
  parameters: {
    docs: {
      description: {
        story:
          "The leg from Philadelphia to New York was taken out, so the next leg departs JFK while the aircraft is in PHL. Mark ready can't be pressed until the chain is whole again.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);

    await expect(await page.findByRole("button", { name: "Mark ready" })).toBeDisabled();
    await expect(page.getByText(/Legs must form a continuous chain/)).toBeInTheDocument();
  },
};

export const ReadyRotation: Story = {
  args: { initialRotation: rotationFixture({ status: RotationStatus.Ready }) },
  parameters: {
    docs: {
      description: { story: "The rotation is already ready, so the page has no Mark ready to press." },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);

    await expect(await page.findByText("Ready")).toBeInTheDocument();
    await expect(page.queryByRole("button", { name: "Mark ready" })).toBeNull();
  },
};
