import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { CabinSeatMap } from "~/features/cabin-layout/model/cabinLayout.model";
import { FlightStatus } from "~/features/flight";
import { RegeneratePassengerManifestModal } from "~/features/flight/components/Modal/RegeneratePassengerManifestModal";
import { natSeatMap } from "../../fixtures/briefing";
import { plannedFlight, withoutCabinLayout } from "../../fixtures/operationsFlight";
import { CAPTAIN, operationsLoadsheet, smallerNatSeatMap } from "../../fixtures/tracking";
import { withApi } from "../../support/api";
import { openedDialog } from "../../support/modal";

const flight = plannedFlight();

const seatMap = fn(async (): Promise<CabinSeatMap> => natSeatMap);
const smallerSeatMap = fn(async (): Promise<CabinSeatMap> => smallerNatSeatMap);

function checkedIn() {
  const boarding = plannedFlight(FlightStatus.CheckedIn);
  boarding.pilot = CAPTAIN;
  return boarding;
}

async function seatMapRead(spy: typeof seatMap) {
  await waitFor(() => expect(spy).toHaveBeenCalledWith("lh-74h"));
  await spy.mock.results[0]?.value;
  await new Promise((resolve) => setTimeout(resolve, 50));
}

const meta = {
  title: "Operations/Flight/Regenerate passenger manifest",
  component: RegeneratePassengerManifestModal,
  decorators: [withApi({ cabinLayoutService: { fetchSeatMap: seatMap } })],
  args: {
    flight,
    preliminary: operationsLoadsheet,
    pilotCheckedIn: false,
    regenerate: fn(),
    cancel: fn(),
  },
  argTypes: {
    flight: { control: false },
    preliminary: { control: false },
    regenerate: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Regenerate manifest on the preliminary loadsheet of a flight's Loadsheet page, for Operations, while the
flight has a preliminary loadsheet and boarding hasn't finished.

- **What it redraws.** Only the passenger manifest and its seat map, from the latest revision of the preliminary
  loadsheet, in the cabin layout the aircraft has now. The loadsheet keeps its figures and its revision, and the cargo
  manifest stays as it is.
- **A smaller cabin.** When the loadsheet plans more passengers than the cabin seats, the loadsheet keeps all of them
  and their weights, and the manifest names only as many as there are seats.
- **After check-in.** The pilot's briefing tells them a new version of the passenger manifest is available.
- **No cabin layout.** Nobody can be seated, so the dialog says to assign a layout to the aircraft first.
`,
      },
    },
  },
} satisfies Meta<typeof RegeneratePassengerManifestModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Regenerating: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "LH82 is still being planned and revision 3 of its preliminary loadsheet plans 348 passengers for the 364 seats of the lh-74h cabin, so everyone is seated and nothing more needs saying.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Regenerate passenger manifest");
    await expect(dialog.getByText(/are drawn again in the/)).toHaveTextContent(
      "The passenger manifest and the seat map are drawn again in the lh-74h cabin, from revision 3 of the preliminary loadsheet. The loadsheet keeps its figures and its revision, and the cargo manifest stays as it is.",
    );

    await seatMapRead(seatMap);
    await expect(dialog.queryByText(/the cabin has/)).toBeNull();
    await expect(dialog.queryByText(/The pilot has checked in/)).toBeNull();

    await userEvent.click(dialog.getByRole("button", { name: "Regenerate manifest for flight LH82" }));

    await expect(args.regenerate).toHaveBeenCalledWith(flight.id);
    await expect(args.cancel).not.toHaveBeenCalled();
  },
};

export const CabinSmallerThanTheLoadsheet: Story = {
  decorators: [withApi({ cabinLayoutService: { fetchSeatMap: smallerSeatMap } })],
  parameters: {
    docs: {
      description: {
        story:
          "The aircraft's cabin layout now seats 300, fewer than the 348 passengers the loadsheet plans. The dialog says the loadsheet keeps all 348 and their weights while the manifest names 300.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Regenerate passenger manifest");

    await expect(await dialog.findByText(/the cabin has/)).toHaveTextContent(
      "The loadsheet plans 348 passengers and the cabin has 300 seats. The loadsheet keeps all of them and their weights, and the manifest names 300.",
    );
    await expect(smallerSeatMap).toHaveBeenCalledWith("lh-74h");

    await userEvent.click(dialog.getByRole("button", { name: "Regenerate manifest for flight LH82" }));

    await expect(args.regenerate).toHaveBeenCalledWith(flight.id);
  },
};

export const PilotCheckedIn: Story = {
  args: { flight: checkedIn(), pilotCheckedIn: true },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot has checked in for LH82, so the dialog warns that their briefing will announce a new version of the passenger manifest. Regenerating is a routine confirm, so it also takes ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Regenerate passenger manifest");
    await expect(dialog.getByText(/The pilot has checked in/)).toHaveTextContent(
      "The pilot has checked in. Their briefing will tell them a new version of the passenger manifest is available, as names, seats and special requests may change.",
    );

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(args.regenerate).toHaveBeenCalledWith(args.flight.id);
  },
};

export const NoCabinLayout: Story = {
  args: { flight: withoutCabinLayout(plannedFlight()) },
  parameters: {
    docs: {
      description: {
        story:
          "D-AIMK has no cabin layout, so nobody is seated and there is no passenger manifest to draw. The dialog says to assign a layout to the aircraft first and asks for no seat map.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Regenerate passenger manifest");
    await expect(dialog.getByText(/has no cabin layout/)).toHaveTextContent(
      "D-AIMK has no cabin layout, so nobody is seated and there is no passenger manifest. Assign a layout to the aircraft first.",
    );
    await expect(dialog.queryByText(/are drawn again in the/)).toBeNull();
    await expect(seatMap).not.toHaveBeenCalled();
  },
};

export const KeepingTheManifest: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations changed their mind: Cancel and Escape both close it and the manifest stays as it is.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Regenerate passenger manifest");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.regenerate).not.toHaveBeenCalled();
  },
};
