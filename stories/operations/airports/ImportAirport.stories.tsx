import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { ImportAirportModal } from "~/features/airport/components/Import/ImportAirportModal";
import { Continent, DataQuality, type ManagedAirport } from "~/features/airport/model/airport.model";
import { withApi } from "../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../support/modal";

const sylt: ManagedAirport = {
  id: "0d7b2c4e-5a91-4f63-8e2d-7c1b9a3f6e54",
  icaoCode: "EDXW",
  iataCode: "GWT",
  city: { id: "8f3a1d6c-2b7e-4c95-a0d4-6e9b2f1c7a38", name: "Westerland" },
  name: "Sylt",
  country: { code: "DE", name: "Germany" },
  timezone: "Europe/Berlin",
  continent: Continent.Europe,
  dataQuality: DataQuality.Low,
  aerodromeType: null,
  annualPassengers: null,
  location: { latitude: 54.9132, longitude: 8.3405 },
  shape: null,
  awaitsOsmUpdate: true,
  osmUpdateFailure: null,
  lastDataUpdate: null,
};

function refusal(statusCode: number, error: string, message: string) {
  return fn(async () => {
    throw { statusCode, error, message };
  });
}

const imported = fn(async () => sylt);
const alreadyHeld = refusal(409, "Conflict", "Airport EDDF (FRA) already exists.");
const unknownCode = refusal(404, "Not Found", "No airport found for IATA code: XXX");
const skyLinkDown = refusal(502, "Bad Gateway", "Bad Gateway");
const unanswered = fn(() => new Promise<never>(() => {}));

const meta = {
  title: "Operations/Airports/Import airport",
  component: ImportAirportModal,
  decorators: [withApi({ airportService: { importByIataCode: imported } })],
  args: {
    close: fn(),
    onImported: fn(),
    onEnterByHand: fn(),
  },
  argTypes: {
    close: { control: false },
    onImported: { control: false },
    onEnterByHand: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Create new on the Airports page, for Operations. They type an IATA code and the API creates the airport from SkyLink, then reads its boundary, runways, terminals, stands and gates from OpenStreetMap in the background and applies them as they come. Once the API answers, the airport's page opens and follows the import. An airport SkyLink doesn't know is entered by hand instead.",
      },
    },
  },
} satisfies Meta<typeof ImportAirportModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Imported: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations type gwt and import Sylt, which the API answers while OpenStreetMap is still being read.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");

    await userEvent.type(dialog.getByRole("textbox", { name: "IATA code*" }), "gwt");
    await userEvent.click(dialog.getByRole("button", { name: /Import airport/ }));

    await waitFor(() => expect(imported).toHaveBeenCalledWith({ iataCode: "GWT" }));
    await waitFor(() => expect(args.onImported).toHaveBeenCalledWith(sylt));
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const ImportedWithTheShortcut: Story = {
  parameters: {
    docs: {
      description: {
        story: "⌘↵ (Ctrl↵ off Apple devices) imports from anywhere in the dialog, as a routine create does.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");

    await userEvent.type(dialog.getByRole("textbox", { name: "IATA code*" }), "GWT");
    await pressConfirmShortcut(canvasElement);

    await waitFor(() => expect(imported).toHaveBeenCalledWith({ iataCode: "GWT" }));
    await waitFor(() => expect(args.onImported).toHaveBeenCalledWith(sylt));
  },
};

export const NeedsThreeLetters: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations typed an ICAO code, so the field asks for three letters and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");

    await userEvent.type(dialog.getByRole("textbox", { name: "IATA code*" }), "EDDF");
    await userEvent.click(dialog.getByRole("button", { name: /Import airport/ }));

    await waitFor(() => expect(dialog.getByText("IATA code must be three letters")).toBeVisible());
    await expect(dialog.getByRole("textbox", { name: "IATA code*" })).toHaveFocus();
    await expect(imported).not.toHaveBeenCalled();
    await expect(args.onImported).not.toHaveBeenCalled();
  },
};

export const AlreadyHeld: Story = {
  decorators: [withApi({ airportService: { importByIataCode: alreadyHeld } })],
  parameters: {
    docs: {
      description: {
        story: "Frankfurt is already in the list, so the API refuses and the field says which airport holds the code.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");

    await userEvent.type(dialog.getByRole("textbox", { name: "IATA code*" }), "FRA");
    await userEvent.click(dialog.getByRole("button", { name: /Import airport/ }));

    await waitFor(() => expect(dialog.getByText("Airport EDDF (FRA) already exists.")).toBeVisible());
    await expect(alreadyHeld).toHaveBeenCalledWith({ iataCode: "FRA" });
    await expect(args.onImported).not.toHaveBeenCalled();
  },
};

export const UnknownToSkyLink: Story = {
  decorators: [withApi({ airportService: { importByIataCode: unknownCode } })],
  parameters: {
    docs: {
      description: {
        story:
          "SkyLink knows no airport under XXX, so the field says so and Operations can enter the airport by hand instead.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");

    await userEvent.type(dialog.getByRole("textbox", { name: "IATA code*" }), "XXX");
    await userEvent.click(dialog.getByRole("button", { name: /Import airport/ }));

    await waitFor(() => expect(dialog.getByText("No airport found for IATA code: XXX")).toBeVisible());
    await expect(args.onImported).not.toHaveBeenCalled();
  },
};

export const SkyLinkUnavailable: Story = {
  decorators: [withApi({ airportService: { importByIataCode: skyLinkDown } })],
  parameters: {
    docs: {
      description: {
        story: "SkyLink didn't answer, so the field asks Operations to try again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");

    await userEvent.type(dialog.getByRole("textbox", { name: "IATA code*" }), "GWT");
    await userEvent.click(dialog.getByRole("button", { name: /Import airport/ }));

    await waitFor(() => expect(dialog.getByText("The airport could not be imported. Try again.")).toBeVisible());
    await expect(args.onImported).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [withApi({ airportService: { importByIataCode: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");

    await userEvent.type(dialog.getByRole("textbox", { name: "IATA code*" }), "GWT");
    await userEvent.click(dialog.getByRole("button", { name: /Import airport/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith({ iataCode: "GWT" });
    await expect(args.onImported).not.toHaveBeenCalled();
  },
};

export const EnteringByHand: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations choose to enter the details by hand, which swaps this dialog for the full form.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");

    await userEvent.click(dialog.getByRole("button", { name: "Enter the details by hand" }));

    await expect(args.onEnterByHand).toHaveBeenCalledTimes(1);
    await expect(imported).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it without importing anything." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");
    await userEvent.type(dialog.getByRole("textbox", { name: "IATA code*" }), "GWT");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(imported).not.toHaveBeenCalled();
  },
};
