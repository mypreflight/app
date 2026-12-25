import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { CreateAirportModal } from "~/features/airport/components/Forms/CreateAirportModal";
import { Continent, DataQuality, type ManagedAirport } from "~/features/airport/model/airport.model";
import type { Country } from "~/features/country/model/country.model";
import type { SkyLinkAirportResponse } from "~/features/skylink/request";
import { withApi } from "../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../support/modal";

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

const countries: Country[] = [
  { code: "DE", name: "Germany", flag: "🇩🇪", continent: Continent.Europe },
  { code: "PL", name: "Poland", flag: "🇵🇱", continent: Continent.Europe },
  { code: "US", name: "United States", flag: "🇺🇸", continent: Continent.NorthAmerica },
];

const warsawFromSkyLink: SkyLinkAirportResponse = {
  icao: "EPWA",
  iata: "WAW",
  name: "Warsaw Chopin Airport",
  city: "Warsaw",
  region: "Masovian",
  country: "Poland",
  elevation_ft: "362",
  latitude: "52.1657",
  longitude: "20.9671",
  timezone: "Europe/Warsaw",
};

const warsaw: ManagedAirport = {
  id: "6b2f0c4e-8d1a-4f37-a9e5-0c3b7d2e6f18",
  icaoCode: "EPWA",
  iataCode: "WAW",
  city: { id: "1e7a3c5b-9f2d-4b60-8c4e-5a1d3f7b9c02", name: "Warsaw" },
  name: "Warsaw Chopin Airport",
  country: { code: "PL", name: "Poland" },
  timezone: "Europe/Warsaw",
  continent: Continent.Europe,
  dataQuality: DataQuality.Low,
  aerodromeType: null,
  annualPassengers: null,
  location: { latitude: 52.1657, longitude: 20.9671 },
  shape: null,
  awaitsOsmUpdate: false,
  osmUpdateFailure: null,
  lastDataUpdate: null,
};

const loadedCountries = async () => countries;
const fromSkyLink = fn(async () => warsawFromSkyLink);
const created = fn(async () => warsaw);
const refused = fn(async () => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { icaoCode: ["Airport EPWA already exists."] },
  };
});
const unanswered = fn(() => new Promise<never>(() => {}));

async function countriesLoaded(dialog: Dialog) {
  await waitFor(() => expect(dialog.getByRole("combobox", { name: /Country/ })).toBeEnabled());
}

function skyLinkCodeField(canvasElement: HTMLElement) {
  const field = canvasElement.ownerDocument.getElementById("skylinkIataCode");
  if (field === null) {
    throw new Error("The SkyLink IATA code field is missing.");
  }

  return field;
}

async function fillFromSkyLink(canvasElement: HTMLElement, dialog: Dialog, iataCode: string) {
  await userEvent.type(skyLinkCodeField(canvasElement), iataCode);
  await userEvent.click(dialog.getByRole("button", { name: "Fill with SkyLink" }));
}

const meta = {
  title: "Operations/Airports/Create airport",
  component: CreateAirportModal,
  decorators: [
    withApi({
      countryService: { fetchAll: loadedCountries },
      skyLinkService: { fetchAirportByIataCode: fromSkyLink },
      airportService: { createNew: created },
    }),
  ],
  args: {
    close: fn(),
    onCreated: fn(),
  },
  argTypes: {
    close: { control: false },
    onCreated: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Enter the details by hand in Import airport, for Operations, when SkyLink doesn't know the airport or its record needs correcting before it is created. Fill from SkyLink looks an airport up by its IATA code and fills in its codes, name, city, country, timezone and position, which Operations then check: the continent always comes back as Europe and the grade as Low. Everything can also be typed by hand, and a boundary drawn on the map. Once the API answers, the list reloads and the dialog closes.",
      },
    },
  },
} satisfies Meta<typeof CreateAirportModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FilledFromSkyLink: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations look up WAW in SkyLink, which fills in Warsaw Chopin with Poland as its country, and create it as it came.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");
    await countriesLoaded(dialog);

    await fillFromSkyLink(canvasElement, dialog, "waw");

    await expect(fromSkyLink).toHaveBeenCalledWith("WAW");
    await waitFor(() => expect(dialog.getByRole("textbox", { name: /^ICAO code/ })).toHaveValue("EPWA"));
    await expect(dialog.getByRole("textbox", { name: /^Airport name/ })).toHaveValue("Warsaw Chopin Airport");
    await expect(dialog.getByRole("combobox", { name: /Country/ })).toHaveValue("PL");
    await expect(dialog.getByRole("combobox", { name: /Timezone/ })).toHaveValue("Europe/Warsaw");

    await userEvent.click(dialog.getByRole("button", { name: /Create airport/ }));

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith({
        icaoCode: "EPWA",
        iataCode: "WAW",
        name: "Warsaw Chopin Airport",
        city: "Warsaw",
        country: "PL",
        timezone: "Europe/Warsaw",
        continent: Continent.Europe,
        dataQuality: DataQuality.Low,
        aerodromeType: null,
        annualPassengers: null,
        location: { latitude: 52.1657, longitude: 20.9671 },
        shape: null,
      }),
    );
    await waitFor(() => expect(args.onCreated).toHaveBeenCalledWith(warsaw));
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const SkyLinkNeedsACode: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Fill was pressed with two letters, so the lookup asks for a 3-letter IATA code and SkyLink isn't asked.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");
    await countriesLoaded(dialog);

    await fillFromSkyLink(canvasElement, dialog, "WA");

    await waitFor(() => expect(dialog.getByText("Enter a 3-letter IATA code")).toBeVisible());
    await expect(fromSkyLink).not.toHaveBeenCalled();
  },
};

export const TypedByHand: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations type Berlin Brandenburg in by hand and create it with ⌘↵ (Ctrl↵ off Apple devices), which a routine create takes from any field.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");
    await countriesLoaded(dialog);

    await userEvent.type(dialog.getByRole("textbox", { name: "IATA code*" }), "BER");
    await userEvent.type(dialog.getByRole("textbox", { name: /^ICAO code/ }), "EDDB");
    await userEvent.type(dialog.getByRole("textbox", { name: /^City/ }), "Berlin");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Airport name/ }), "Berlin Brandenburg");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Country/ }), "DE");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Timezone/ }), "Europe/Berlin");
    const latitude = dialog.getByRole("spinbutton", { name: /Latitude/ });
    await userEvent.clear(latitude);
    await userEvent.type(latitude, "52.3667");
    const longitude = dialog.getByRole("spinbutton", { name: /Longitude/ });
    await userEvent.clear(longitude);
    await userEvent.type(longitude, "13.5033");
    await pressConfirmShortcut(canvasElement);

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith({
        icaoCode: "EDDB",
        iataCode: "BER",
        name: "Berlin Brandenburg",
        city: "Berlin",
        country: "DE",
        timezone: "Europe/Berlin",
        continent: Continent.Europe,
        dataQuality: DataQuality.Low,
        aerodromeType: null,
        annualPassengers: null,
        location: { latitude: 52.3667, longitude: 13.5033 },
        shape: null,
      }),
    );
    await waitFor(() => expect(args.onCreated).toHaveBeenCalled());
  },
};

export const RequiredFields: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Create was pressed on an empty form, so each required field says so, the first one takes focus and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");
    await countriesLoaded(dialog);
    await userEvent.click(dialog.getByRole("button", { name: /Create airport/ }));

    await waitFor(() => expect(dialog.getByText("IATA code is required")).toBeVisible());
    await expect(dialog.getByText("ICAO code is required")).toBeVisible();
    await expect(dialog.getByText("City is required")).toBeVisible();
    await expect(dialog.getByText("Airport name is required")).toBeVisible();
    await expect(dialog.getByText("Country is required")).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: "IATA code*" })).toHaveFocus();
    await expect(created).not.toHaveBeenCalled();
    await expect(args.onCreated).not.toHaveBeenCalled();
  },
};

export const CountriesLoading: Story = {
  decorators: [
    withApi({
      countryService: { fetchAll: () => new Promise<never>(() => {}) },
      skyLinkService: { fetchAirportByIataCode: fromSkyLink },
      airportService: { createNew: created },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "The country list hasn't loaded yet, so the Country field waits, disabled, until it has.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");
    await expect(dialog.getByRole("combobox", { name: /Country/ })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: /Create airport/ })).toBeEnabled();
  },
};

export const Refused: Story = {
  decorators: [
    withApi({
      countryService: { fetchAll: loadedCountries },
      skyLinkService: { fetchAirportByIataCode: fromSkyLink },
      airportService: { createNew: refused },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "Warsaw Chopin is already in the list, so the API refuses and the dialog says why under the ICAO code.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");
    await countriesLoaded(dialog);
    await fillFromSkyLink(canvasElement, dialog, "WAW");
    await waitFor(() => expect(dialog.getByRole("textbox", { name: /^ICAO code/ })).toHaveValue("EPWA"));
    await userEvent.click(dialog.getByRole("button", { name: /Create airport/ }));

    await waitFor(() => expect(dialog.getByText("Airport EPWA already exists.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.onCreated).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [
    withApi({
      countryService: { fetchAll: loadedCountries },
      skyLinkService: { fetchAirportByIataCode: fromSkyLink },
      airportService: { createNew: unanswered },
    }),
  ],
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
    await countriesLoaded(dialog);
    await fillFromSkyLink(canvasElement, dialog, "WAW");
    await waitFor(() => expect(dialog.getByRole("textbox", { name: /^ICAO code/ })).toHaveValue("EPWA"));
    await userEvent.click(dialog.getByRole("button", { name: /Create airport/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(expect.objectContaining({ icaoCode: "EPWA" }));
    await expect(args.onCreated).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it without creating anything." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create airport");
    await userEvent.type(dialog.getByRole("textbox", { name: "IATA code*" }), "BER");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(created).not.toHaveBeenCalled();
  },
};
