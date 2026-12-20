import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { UpdateAirportModal } from "~/features/airport/components/Forms/UpdateAirportModal";
import { Continent, DataQuality } from "~/features/airport/model/airport.model";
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

const loadedCountries = async () => countries;
const saved = fn(async () => settledAirport(frankfurt));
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
    airport: frankfurt,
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
          "Opens from Update airport data in an airport's header, for Operations. It holds the airport's codes, city and name, its data quality grade, country, timezone and continent, its position and the boundary drawn on the map, and saves them all at once. The grade is set here by hand; only a reviewed OpenStreetMap upgrade raises it on its own.",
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
