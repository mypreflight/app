import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { CabinSeatMap } from "~/features/cabin-layout/model/cabinLayout.model";
import { UpdatePreliminaryLoadsheetModal } from "~/features/flight/components/Modal/UpdatePreliminaryLoadsheetModal";
import { natSeatMap } from "../../fixtures/briefing";
import { plannedFlight, plannedFreighter } from "../../fixtures/operationsFlight";
import {
  freighterLoadsheet,
  loadsheetAsIssued,
  loadsheetWithoutCabinSplit,
  operationsLoadsheet,
} from "../../fixtures/tracking";
import { withApi } from "../../support/api";
import { openedDialog } from "../../support/modal";

const flight = plannedFlight();
const freighter = plannedFreighter();

const seatMap = fn(async (): Promise<CabinSeatMap> => natSeatMap);

const meta = {
  title: "Operations/Flight/Preliminary loadsheet",
  component: UpdatePreliminaryLoadsheetModal,
  decorators: [withApi({ cabinLayoutService: { fetchSeatMap: seatMap } })],
  args: {
    flight,
    preliminary: operationsLoadsheet,
    update: fn(),
    cancel: fn(),
  },
  argTypes: {
    flight: { control: false },
    preliminary: { control: false },
    update: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Fill or Update on the preliminary loadsheet of a flight's Loadsheet page, for Operations, until boarding finishes. It is the loadsheet form in two steps, payload then fuel, filled with the latest revision of the preliminary loadsheet or with zeros when there is none yet. The passengers go in per cabin of the cabin layout the aircraft has, read from its seat map, and the fuel step carries the block and taxi times of the flight's schedule. Saving sends the whole loadsheet, which becomes the flight's next revision, and the passenger manifest is drawn again from it. When the API refuses it, such as more passengers than the cabin seats or a payload too small for the load, the page says why and the dialog stays open.",
      },
    },
  },
} satisfies Meta<typeof UpdatePreliminaryLoadsheetModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const UpdatingThePreliminary: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "LH82 has revision 3 of its preliminary loadsheet: 348 passengers across the four cabins of the lh-74h layout. Operations open it, go through both steps and save it unchanged.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    await expect(dialog.getByText("Step 1 of 2")).toBeInTheDocument();
    await expect(await dialog.findByRole("spinbutton", { name: "Business" })).toHaveValue(76);
    await expect(seatMap).toHaveBeenCalledWith("lh-74h");
    await expect(dialog.getByText("80 seats")).toBeInTheDocument();
    await expect(dialog.getByRole("textbox", { name: "Total passengers" })).toHaveValue("348");
    await expect(dialog.getByRole("spinbutton", { name: /^Cabin crew/ })).toHaveValue(12);

    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(dialog.getByRole("heading", { name: "Plan preliminary fuel" })).toBeInTheDocument());
    await expect(dialog.getByText("block: 8h 25m")).toBeInTheDocument();
    await expect(dialog.getByText("taxi: 0h 20m")).toBeInTheDocument();
    await expect(dialog.getByRole("spinbutton", { name: /^Trip/ })).toHaveValue(42.77);

    await userEvent.click(dialog.getByRole("button", { name: "Update loadsheet for flight LH82" }));

    await waitFor(() => expect(args.update).toHaveBeenCalledWith(flight.id, loadsheetAsIssued()));
    await expect(args.cancel).not.toHaveBeenCalled();
  },
};

export const WithoutCabinSplit: Story = {
  args: { preliminary: loadsheetWithoutCabinSplit },
  parameters: {
    docs: {
      description: {
        story:
          "LH82's revision 3 plans 348 passengers with no cabin split, as a loadsheet issued before splits were recorded does. The cabins open empty, the total keeps the loadsheet's 348, and saving it unchanged sends 348 passengers with no split.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    await expect(await dialog.findByRole("spinbutton", { name: "Business" })).toHaveValue(null);
    await expect(dialog.getByRole("textbox", { name: "Total passengers" })).toHaveValue("348");
    await expect(dialog.getByText(/load factor/)).toHaveTextContent("of 364 seats · 96% load factor");

    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(dialog.getByRole("heading", { name: "Plan preliminary fuel" })).toBeInTheDocument());
    await userEvent.click(dialog.getByRole("button", { name: "Update loadsheet for flight LH82" }));

    await waitFor(() =>
      expect(args.update).toHaveBeenCalledWith(flight.id, loadsheetAsIssued({ passengersByCabin: undefined })),
    );
  },
};

export const SavingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Each step is a routine confirm: ⌘↵ (Ctrl↵ off Apple devices) moves on from the payload, and again saves the fuel.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    await dialog.findByRole("spinbutton", { name: "Business" });

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await waitFor(() => expect(dialog.getByText("Step 2 of 2")).toBeInTheDocument());
    await expect(args.update).not.toHaveBeenCalled();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await waitFor(() => expect(args.update).toHaveBeenCalledWith(flight.id, loadsheetAsIssued()));
  },
};

export const FillingTheFirst: Story = {
  args: { preliminary: null },
  parameters: {
    docs: {
      description: {
        story:
          "LH82 has no preliminary loadsheet yet, so the form opens with zeros and an empty cabin split. A loadsheet without a pilot or a zero-fuel weight can't be saved: Continue stays on the payload and each field says why.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    await expect(await dialog.findByRole("spinbutton", { name: "Business" })).toHaveValue(null);
    await expect(dialog.getByRole("textbox", { name: "Total passengers" })).toHaveValue("0");
    await expect(dialog.getByRole("spinbutton", { name: /^Pilots/ })).toHaveValue(0);

    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(dialog.getByText("At least 1 pilot is required")).toBeVisible());
    await expect(dialog.getByText("Must be a positive number")).toBeVisible();
    await expect(dialog.getByText("Step 1 of 2")).toBeInTheDocument();
    await expect(args.update).not.toHaveBeenCalled();
  },
};

export const FreighterWithoutCabinLayout: Story = {
  args: { flight: freighter, preliminary: freighterLoadsheet },
  parameters: {
    docs: {
      description: {
        story:
          "AA2021 is a freighter whose aircraft has no cabin layout, so no seat map is read and the people aboard besides the crew go in as one figure of supernumeraries. The fuel step carries its own schedule.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    await expect(dialog.getByRole("spinbutton", { name: /^Supernumeraries/ })).toHaveValue(1);
    await expect(dialog.queryByRole("spinbutton", { name: "Business" })).toBeNull();
    await expect(seatMap).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(dialog.getByText("block: 8h 50m")).toBeInTheDocument());
    await userEvent.click(dialog.getByRole("button", { name: "Update loadsheet for flight AA2021" }));

    await waitFor(() =>
      expect(args.update).toHaveBeenCalledWith(
        freighter.id,
        expect.objectContaining({ passengers: 1, cargo: 30.1, payload: 30.2, zeroFuelWeight: 112.6, blockFuel: 48.26 }),
      ),
    );
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations changed the cabin crew, then Cancel and Escape both close it without saving.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    const cabinCrew = dialog.getByRole("spinbutton", { name: /^Cabin crew/ });
    await userEvent.clear(cabinCrew);
    await userEvent.type(cabinCrew, "14");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.update).not.toHaveBeenCalled();
  },
};
