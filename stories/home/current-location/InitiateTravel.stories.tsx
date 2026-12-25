import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { InitiateTravelModal } from "~/features/travel/components/InitiateTravelModal";
import { UserRole } from "~/features/user/model/user.model";
import { airportMarker, outlinesOf } from "../../fixtures/airports";
import { boston, fleetAirports, newYork, philadelphia } from "../../fixtures/fleet";
import { rickDoe } from "../../fixtures/pilot";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { openedDialog } from "../../support/modal";

const outlineOf = outlinesOf(fleetAirports);
const airportsLoaded = fn(async () => fleetAirports.map(airportMarker));
const travelled = fn(async () => []);

function refusal(statusCode: number, error: string, message: string, violations?: Record<string, string[]>) {
  return fn(async () => Promise.reject({ statusCode, error, message, violations }));
}

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

async function pickDestination(dialog: Dialog, search: string, option: RegExp) {
  await userEvent.click(dialog.getByRole("combobox", { name: /^Destination airport/ }));
  await userEvent.keyboard(search);
  await userEvent.click(await within(document.body).findByRole("option", { name: option }));
}

const meta = {
  title: "Home/Current location/Initiate travel",
  component: InitiateTravelModal,
  decorators: [
    withApi({
      airportService: { fetchMarkers: airportsLoaded, fetchOutline: outlineOf },
      travelService: { requestManualTravel: travelled },
    }),
    signedInAs(UserRole.CabinCrew, rickDoe.id),
  ],
  args: {
    currentAirportId: philadelphia.id,
    close: fn(),
    onTravelCreated: fn(),
  },
  argTypes: {
    currentAirportId: { control: false },
    close: { control: false },
    onTravelCreated: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from New travel on the dashboard's Current location card, for pilots, unless they are already travelling or their location didn't load. It moves the pilot, as company travel, to the airport their next flight departs from when that isn't where their last flight ended. The airport they are at is not offered. Once the travel is recorded the card shows it.",
      },
    },
  },
} satisfies Meta<typeof InitiateTravelModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Travelling: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Rick's last flight ended in Philadelphia and his next one leaves from New York JFK, so he travels there.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Initiate travel");
    await expect(dialog.getByText(/This repositions you to the new departure airport/)).toBeInTheDocument();
    await waitFor(() => expect(airportsLoaded).toHaveBeenCalled());

    await pickDestination(dialog, "JFK", /New York JFK/);
    await userEvent.click(dialog.getByRole("button", { name: /^Initiate travel/ }));

    await waitFor(() => expect(args.close).toHaveBeenCalled());
    await expect(travelled).toHaveBeenCalledWith(rickDoe.id, { destinationAirportId: newYork.id });
    await expect(args.onTravelCreated).toHaveBeenCalled();
  },
};

export const TravellingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A routine confirm, so ⌘↵ (Ctrl↵ off Apple devices) initiates it. Picking Boston with Enter leaves the focus outside the dialog, so it takes a click back into the dialog first.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Initiate travel");
    await waitFor(() => expect(airportsLoaded).toHaveBeenCalled());

    await userEvent.click(dialog.getByRole("combobox", { name: /^Destination airport/ }));
    await userEvent.keyboard("Boston");
    await within(document.body).findByRole("option", { name: /Boston Logan Intl/ });
    await userEvent.keyboard("{Enter}");
    await userEvent.click(dialog.getByText(/This repositions you to the new departure airport/));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(travelled).toHaveBeenCalledWith(rickDoe.id, { destinationAirportId: boston.id }));
    await waitFor(() => expect(args.onTravelCreated).toHaveBeenCalled());
  },
};

export const CurrentAirportNotOffered: Story = {
  parameters: {
    docs: {
      description: {
        story: "Rick is already in Philadelphia, so searching for PHL finds nothing to travel to.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Initiate travel");
    await waitFor(() => expect(airportsLoaded).toHaveBeenCalled());

    await userEvent.click(dialog.getByRole("combobox", { name: /^Destination airport/ }));
    await userEvent.keyboard("PHL");

    await expect(await within(document.body).findByText("No matches found.")).toBeInTheDocument();
  },
};

export const LocationUnknown: Story = {
  args: { currentAirportId: undefined },
  parameters: {
    docs: {
      description: {
        story: "The app doesn't know where Rick is, so every airport is offered, Philadelphia included.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Initiate travel");
    await waitFor(() => expect(airportsLoaded).toHaveBeenCalled());

    await userEvent.click(dialog.getByRole("combobox", { name: /^Destination airport/ }));
    await userEvent.keyboard("PHL");

    await expect(await within(document.body).findByRole("option", { name: /Philadelphia Intl/ })).toBeInTheDocument();
  },
};

export const DestinationRequired: Story = {
  parameters: {
    docs: {
      description: { story: "Initiate travel was pressed with no destination, so the form asks for one." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Initiate travel");
    await userEvent.click(dialog.getByRole("button", { name: /^Initiate travel/ }));

    await waitFor(() => expect(dialog.getByText("Destination airport is required")).toBeVisible());
    await expect(travelled).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const DestinationRefused: Story = {
  decorators: [
    withApi({
      airportService: { fetchMarkers: airportsLoaded, fetchOutline: outlineOf },
      travelService: {
        requestManualTravel: refusal(400, "Bad Request", "Bad Request", {
          destinationAirportId: ["destinationAirportId must be a UUID"],
        }),
      },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "The API refused the destination itself, so the dialog stays open and says why under the field.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Initiate travel");
    await waitFor(() => expect(airportsLoaded).toHaveBeenCalled());
    await pickDestination(dialog, "JFK", /New York JFK/);
    await userEvent.click(dialog.getByRole("button", { name: /^Initiate travel/ }));

    await waitFor(() => expect(dialog.getByText("destinationAirportId must be a UUID")).toBeVisible());
    await expect(args.onTravelCreated).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

const noCurrentAirport = refusal(400, "Bad Request", "User has no current airport to travel from.");

export const TravelRefused: Story = {
  args: { currentAirportId: undefined },
  decorators: [
    withApi({
      airportService: { fetchMarkers: airportsLoaded, fetchOutline: outlineOf },
      travelService: { requestManualTravel: noCurrentAirport },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The API refused the travel as a whole, here because it has no airport to move Rick from. The app tells him in a notice with the API's reason, and the dialog stays open.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Initiate travel");
    await waitFor(() => expect(airportsLoaded).toHaveBeenCalled());
    await pickDestination(dialog, "JFK", /New York JFK/);
    await userEvent.click(dialog.getByRole("button", { name: /^Initiate travel/ }));

    await waitFor(() =>
      expect(noCurrentAirport).toHaveBeenCalledWith(rickDoe.id, { destinationAirportId: newYork.id }),
    );
    await expect(dialog.getByRole("button", { name: /^Initiate travel/ })).toBeEnabled();
    await expect(args.onTravelCreated).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const StayingPut: Story = {
  parameters: {
    docs: {
      description: { story: "Cancel and Escape both close it and Rick stays where he is." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Initiate travel");
    await waitFor(() => expect(airportsLoaded).toHaveBeenCalled());
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(travelled).not.toHaveBeenCalled();
  },
};
