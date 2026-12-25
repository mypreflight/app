import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { RepositionAircraftModal } from "~/features/aircraft/components/AircraftDetails/RepositionAircraftModal";
import { airportMarker, outlinesOf } from "../../../fixtures/airports";
import { boston, fleetAirports, n724an, newYork } from "../../../fixtures/fleet";
import { withApi } from "../../../support/api";
import { openedDialog } from "../../../support/modal";

const outlineOf = outlinesOf(fleetAirports);
const airportsLoaded = fn(async () => fleetAirports.map(airportMarker));

const meta = {
  title: "Operations/Operators/Aircraft/Reposition aircraft",
  component: RepositionAircraftModal,
  decorators: [withApi({ airportService: { fetchMarkers: airportsLoaded, fetchOutline: outlineOf } })],
  args: {
    aircraft: n724an,
    reposition: fn(),
    cancel: fn(),
  },
  argTypes: {
    aircraft: { control: false },
    reposition: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Reposition on the Current location card of an aircraft's Flights tab, for Operations, while the aircraft is on the ground. It says where the aircraft stands and moves it to another airport without a flight, as a dead-head reposition. The airport it stands at is not offered.",
      },
    },
  },
} satisfies Meta<typeof RepositionAircraftModal>;

export default meta;

type Story = StoryObj<typeof meta>;

async function searchDestination(dialog: Awaited<ReturnType<typeof openedDialog>>, search: string) {
  await userEvent.click(dialog.getByRole("combobox", { name: /^Destination/ }));
  await userEvent.keyboard(search);

  return within(document.body);
}

export const Repositioning: Story = {
  parameters: {
    docs: {
      description: {
        story: "N724AN stands in Philadelphia after its last flight. Operations move it to New York JFK.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Reposition aircraft");
    await expect(dialog.getByText(/Repositioning from/)).toHaveTextContent(
      "Repositioning from PHL — Philadelphia Intl.",
    );
    await waitFor(() => expect(airportsLoaded).toHaveBeenCalled());

    const page = await searchDestination(dialog, "JFK");
    await userEvent.click(await page.findByRole("option", { name: /New York JFK/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Reposition/ }));

    await waitFor(() => expect(args.reposition).toHaveBeenCalledWith(newYork.id));
  },
};

export const RepositioningWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A routine confirm, so ⌘↵ (Ctrl↵ off Apple devices) repositions it. Picking Boston with Enter leaves the focus outside the dialog, so it takes a click back into the dialog first.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Reposition aircraft");
    await waitFor(() => expect(airportsLoaded).toHaveBeenCalled());

    const page = await searchDestination(dialog, "Boston");
    await page.findByRole("option", { name: /Boston Logan Intl/ });
    await userEvent.keyboard("{Enter}");
    await userEvent.click(dialog.getByText(/Repositioning from/));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(args.reposition).toHaveBeenCalledWith(boston.id));
  },
};

export const CurrentAirportNotOffered: Story = {
  parameters: {
    docs: {
      description: {
        story: "The aircraft is already in Philadelphia, so searching for PHL finds nothing to move it to.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Reposition aircraft");
    await waitFor(() => expect(airportsLoaded).toHaveBeenCalled());

    const page = await searchDestination(dialog, "PHL");
    await expect(await page.findByText("No matches found.")).toBeInTheDocument();
  },
};

export const DestinationRequired: Story = {
  parameters: {
    docs: {
      description: {
        story: "Reposition was pressed with no destination, so the form asks for one and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Reposition aircraft");
    await userEvent.click(dialog.getByRole("button", { name: /^Reposition/ }));

    await waitFor(() => expect(dialog.getByText("Destination is required")).toBeVisible());
    await expect(args.reposition).not.toHaveBeenCalled();
  },
};

export const NeverFlown: Story = {
  args: { aircraft: { ...n724an, lastAirport: null, lastAirportUpdatedAt: null } },
  parameters: {
    docs: {
      description: {
        story:
          "The aircraft has no recorded location yet, so the dialog doesn't say where it moves from and every airport is offered.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Reposition aircraft");
    await expect(dialog.queryByText(/Repositioning from/)).toBeNull();
    await waitFor(() => expect(airportsLoaded).toHaveBeenCalled());

    const page = await searchDestination(dialog, "PHL");
    await expect(await page.findByRole("option", { name: /Philadelphia Intl/ })).toBeInTheDocument();
  },
};

export const KeepingItWhereItIs: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without repositioning." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Reposition aircraft");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.reposition).not.toHaveBeenCalled();
  },
};
