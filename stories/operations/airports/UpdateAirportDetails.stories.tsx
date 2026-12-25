import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { UpdateAirportModal } from "~/features/airport/components/Forms/UpdateAirportModal";
import { AerodromeType, Continent, DataQuality, type ManagedAirport } from "~/features/airport/model/airport.model";
import type { Country } from "~/features/country/model/country.model";
import { settledAirport } from "../../fixtures/airports";
import { frankfurt } from "../../fixtures/frankfurt";
import { withApi } from "../../support/api";
import { openedDialog } from "../../support/modal";

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

const countries: Country[] = [
  { code: "AT", name: "Austria", flag: "🇦🇹", continent: Continent.Europe },
  { code: "DE", name: "Germany", flag: "🇩🇪", continent: Continent.Europe },
  { code: "PL", name: "Poland", flag: "🇵🇱", continent: Continent.Europe },
];

const typedFrankfurt: ManagedAirport = {
  ...settledAirport(frankfurt),
  aerodromeType: AerodromeType.InternationalHub,
  annualPassengers: { count: 63_100_559, year: 2025, source: "Eurostat" },
};

const loadedCountries = async () => countries;
const saved = fn(async () => typedFrankfurt);
const refused = fn(async () => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { iataCode: ["IATA code FRA is already used by another airport."] },
  };
});
const unanswered = fn(() => new Promise<never>(() => {}));

async function countriesLoaded(dialog: Dialog) {
  await waitFor(() => expect(dialog.getByRole("combobox", { name: /Country/ })).toBeEnabled());
}

const meta = {
  title: "Operations/Airports/Update airport details",
  component: UpdateAirportModal,
  decorators: [withApi({ countryService: { fetchAll: loadedCountries }, airportService: { update: saved } })],
  args: {
    airport: typedFrankfurt,
    close: fn(),
  },
  argTypes: {
    airport: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Update airport data in an airport's header, for Operations. It holds the airport's codes, city and name, its data quality grade, its type and passengers a year, country, timezone and continent, its position and the boundary drawn on the map, and saves them all at once. The grade is set here by hand; only a reviewed OpenStreetMap upgrade raises it on its own.",
      },
    },
  },
} satisfies Meta<typeof UpdateAirportModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Saving: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations rename Frankfurt am Main to Frankfurt Airport and save. Everything else goes back as it was.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update airport details");
    await countriesLoaded(dialog);
    await expect(dialog.getByRole("textbox", { name: /^ICAO code/ })).toHaveValue("EDDF");
    await expect(dialog.getByRole("combobox", { name: /Country/ })).toHaveValue("DE");
    await expect(dialog.getByRole("combobox", { name: /Timezone/ })).toHaveValue("Europe/Berlin");
    await expect(dialog.getByRole("combobox", { name: /Data quality/ })).toHaveValue(DataQuality.Flagship);
    await expect(dialog.getByRole("combobox", { name: /Airport type/ })).toHaveValue(AerodromeType.InternationalHub);
    await expect(dialog.getByRole("textbox", { name: "Passengers a year" })).toHaveValue("63,100,559");

    const name = dialog.getByRole("textbox", { name: /^Airport name/ });
    await userEvent.clear(name);
    await userEvent.type(name, "Frankfurt Airport");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(frankfurt.id, {
        icaoCode: "EDDF",
        iataCode: "FRA",
        name: "Frankfurt Airport",
        city: "Frankfurt",
        country: "DE",
        timezone: "Europe/Berlin",
        continent: Continent.Europe,
        dataQuality: DataQuality.Flagship,
        aerodromeType: AerodromeType.InternationalHub,
        annualPassengers: { count: 63_100_559, year: 2025, source: "Eurostat" },
        location: { latitude: 50.0333, longitude: 8.5706 },
        shape: null,
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const SavingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations grade Frankfurt down to High and save with ⌘↵ (Ctrl↵ off Apple devices), which a routine save takes from any field.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Update airport details");
    await countriesLoaded(dialog);
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Data quality/ }), DataQuality.High);
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(
        frankfurt.id,
        expect.objectContaining({ icaoCode: "EDDF", country: "DE", dataQuality: DataQuality.High }),
      ),
    );
  },
};

export const NewCount: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A new year's count is pasted in with spaces between the thousands, the way many sources print it, and the airport becomes a commercial one.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Update airport details");
    await countriesLoaded(dialog);
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Airport type/ }), AerodromeType.Commercial);
    const count = dialog.getByRole("textbox", { name: "Passengers a year" });
    await userEvent.clear(count);
    await userEvent.type(count, "64 250 000");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(
        frankfurt.id,
        expect.objectContaining({
          aerodromeType: AerodromeType.Commercial,
          annualPassengers: { count: 64_250_000, year: 2025, source: "Eurostat" },
        }),
      ),
    );
  },
};

export const CountCleared: Story = {
  parameters: {
    docs: {
      description: { story: "All three passenger fields are emptied, so the airport is saved without a count." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Update airport details");
    await countriesLoaded(dialog);
    for (const name of ["Passengers a year", "Year counted", "Source"]) {
      await userEvent.clear(dialog.getByRole("textbox", { name }));
    }
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(frankfurt.id, expect.objectContaining({ annualPassengers: null })),
    );
  },
};

export const CountIncomplete: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A count is saved only with its year and its source. Here the count isn't a whole number, the year is still to come and the source is missing, so each field says so and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Update airport details");
    await countriesLoaded(dialog);
    const count = dialog.getByRole("textbox", { name: "Passengers a year" });
    await userEvent.clear(count);
    await userEvent.type(count, "63.1 million");
    const year = dialog.getByRole("textbox", { name: "Year counted" });
    await userEvent.clear(year);
    await userEvent.type(year, "2090");
    await userEvent.clear(dialog.getByRole("textbox", { name: "Source" }));
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Enter a whole number, such as 63,100,559")).toBeVisible());
    await expect(dialog.getByText("Enter a year from 1950 to this one")).toBeVisible();
    await expect(dialog.getByText("Enter who published the count")).toBeVisible();
    await expect(saved).not.toHaveBeenCalled();
  },
};

export const WithoutType: Story = {
  args: { airport: settledAirport(frankfurt) },
  parameters: {
    docs: {
      description: {
        story:
          "An airport that was just imported has no type and no count. Saving something else leaves it that way instead of picking a type for it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Update airport details");
    await countriesLoaded(dialog);
    await expect(dialog.getByRole("combobox", { name: /Airport type/ })).toHaveDisplayValue("Not set");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(
        frankfurt.id,
        expect.objectContaining({ aerodromeType: null, annualPassengers: null }),
      ),
    );
  },
};

export const Invalid: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The ICAO code is a letter short and the IATA code two, so the form says so under each field and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update airport details");
    await countriesLoaded(dialog);
    const icaoCode = dialog.getByRole("textbox", { name: /^ICAO code/ });
    await userEvent.clear(icaoCode);
    await userEvent.type(icaoCode, "EDD");
    const iataCode = dialog.getByRole("textbox", { name: /^IATA code/ });
    await userEvent.clear(iataCode);
    await userEvent.type(iataCode, "F");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("ICAO code must be exactly 4 characters")).toBeVisible());
    await expect(dialog.getByText("IATA code must be exactly 3 uppercase letters")).toBeVisible();
    await expect(saved).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  decorators: [withApi({ countryService: { fetchAll: loadedCountries }, airportService: { update: refused } })],
  parameters: {
    docs: {
      description: { story: "The API refused the IATA code, so the dialog stays open and says why under the field." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update airport details");
    await countriesLoaded(dialog);
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("IATA code FRA is already used by another airport.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [
    withApi({
      countryService: { fetchAll: loadedCountries },
      airportService: { update: unanswered },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered the save yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update airport details");
    await countriesLoaded(dialog);
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(frankfurt.id, expect.objectContaining({ icaoCode: "EDDF" }));
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it and leave the airport as it was." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update airport details");
    await userEvent.type(dialog.getByRole("textbox", { name: /^City/ }), " am Main");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(saved).not.toHaveBeenCalled();
  },
};
