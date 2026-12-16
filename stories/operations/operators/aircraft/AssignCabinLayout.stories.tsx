import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AssignCabinLayoutModal } from "~/features/aircraft/components/AircraftDetails/AssignCabinLayoutModal";
import type { Aircraft } from "~/features/aircraft/model/aircraft.model";
import {
  type CabinLayout,
  type CabinLayoutFilters,
  LayoutMatch,
} from "~/features/cabin-layout/model/cabinLayout.model";
import {
  aa77w,
  aa77wVariant2,
  aa321,
  aa772,
  airbusA321,
  americanAirlines,
  cx77w,
  kl77w,
  n117nn,
  n724an,
  n724anSuggestions,
} from "../../../fixtures/fleet";
import { withApi } from "../../../support/api";
import { openedDialog } from "../../../support/modal";

const PAGE_SIZE = 24;
const WHOLE_CATALOGUE_SIZE = 1284;
const CATALOGUE_AIRLINES = ["AC", "AF", "AI", "AY", "AZ", "BA", "CA", "CX", "DL", "EK", "EY", "IB"];
const CATALOGUE_TYPES = ["319", "320", "321", "332", "333", "359", "388", "738", "772", "77W", "789", "7M8"];

const filedLayouts = [aa77w, aa77wVariant2, aa321, aa772, cx77w, kl77w];

function wholeCataloguePage(offset: number, limit: number): CabinLayout[] {
  return Array.from({ length: limit }, (_, index) => {
    const position = offset + index;
    const airline = CATALOGUE_AIRLINES[Math.floor(position / CATALOGUE_TYPES.length) % CATALOGUE_AIRLINES.length];
    const type = CATALOGUE_TYPES[position % CATALOGUE_TYPES.length];

    return { ...aa77w, id: `${airline.toLowerCase()}-${type.toLowerCase()}`, airlineIata: airline, aircraftIata: type };
  });
}

const browsed = fn(async ({ airlineIata, aircraftIata, limit = PAGE_SIZE, offset = 0 }: CabinLayoutFilters = {}) => {
  if (airlineIata === undefined && aircraftIata === undefined) {
    return { items: wholeCataloguePage(offset, limit), total: WHOLE_CATALOGUE_SIZE, limit, offset };
  }

  const matching = filedLayouts.filter(
    (layout) =>
      (airlineIata === undefined || layout.airlineIata === airlineIata) &&
      (aircraftIata === undefined || layout.aircraftIata === aircraftIata),
  );

  return { items: matching.slice(offset, offset + limit), total: matching.length, limit, offset };
});

const suggestedOutOfRank = fn(async () => ({
  items: [...n724anSuggestions].reverse(),
  total: n724anSuggestions.length,
}));

const unanswered = () => new Promise<never>(() => {});

const unavailable = async () => {
  throw { statusCode: 503, message: "Service Unavailable" };
};

const businessJet: Aircraft = {
  ...n117nn,
  id: "0c6e2a9f-5b13-4d78-a4e0-9f2b7c1d8e65",
  registration: "N737AA",
  airframe: { ...airbusA321, type: "BBJ2", iataType: null, name: "Boeing 737 BBJ2" },
};

const airlineOnlySuggestions = fn(async () => {
  const items = [aa321, aa772, aa77w, aa77wVariant2].map((layout) => ({ ...layout, match: LayoutMatch.Airline }));

  return { items, total: items.length };
});

function sectionUnder(dialog: Awaited<ReturnType<typeof openedDialog>>, heading: string) {
  return within(dialog.getByRole("heading", { name: heading }).closest("section") as HTMLElement);
}

const meta = {
  title: "Operations/Operators/Aircraft/Assign cabin layout",
  component: AssignCabinLayoutModal,
  decorators: [
    withApi({
      aircraftService: { fetchCabinLayoutSuggestions: suggestedOutOfRank },
      cabinLayoutService: { list: browsed },
    }),
  ],
  args: {
    aircraft: n724an,
    operatorId: americanAirlines.id,
    airlineIata: americanAirlines.iataCode,
    assign: fn(),
    cancel: fn(),
  },
  argTypes: {
    aircraft: { control: false },
    assign: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Assign layout or Change layout on the Cabin layout card of an aircraft's Seat layout tab, for Operations.
Seat maps come from AeroLOPA, which catalogues cabins by airline and configuration with no registration index, so
Operations pick the layout by hand. The cabin it gets is what its flights seat passengers against.

- **Suggestions.** Catalogued layouts ranked by match: the operator's airline and the aircraft type first, then the
  airline alone, then the type alone. The airframe's IATA type code bridges its ICAO designator to AeroLOPA's codes;
  an airframe without one is matched on the airline alone. A withdrawn layout says so.
- **The catalogue.** Any catalogued layout can be assigned, also one the suggestions don't name, by browsing the
  catalogue by airline and type code, 24 at a time.
- **Changing a layout.** The assigned layout opens chosen and marked, and the confirm waits until another one is chosen.
`,
      },
    },
  },
} satisfies Meta<typeof AssignCabinLayoutModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RankedSuggestions: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "N724AN, AA's 777-300ER, flies the aa-77w cabin. The suggestions come back in any order and the dialog ranks them: AA's two 777-300ER cabins, AA's other cabins, one of them withdrawn, then other airlines' 777-300ERs. Operations switch it to the second AA cabin.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change cabin layout");
    await waitFor(() => expect(suggestedOutOfRank).toHaveBeenCalledWith(americanAirlines.id, n724an.id));

    const suggestions = sectionUnder(dialog, "Suggested for N724AN");
    const ranks = await suggestions.findAllByText(/^Same /);
    await expect(ranks.map((rank) => rank.textContent)).toEqual([
      "Same airline and aircraft type",
      "Same airline",
      "Same aircraft type",
    ]);

    const assigned = suggestions.getByRole("button", { name: /aa-77w(?!-)/ });
    await expect(assigned).toHaveAttribute("aria-pressed", "true");
    await expect(assigned).toHaveTextContent("Assigned");
    await expect(suggestions.getByRole("button", { name: /aa-772/ })).toHaveTextContent("Retired");

    const change = dialog.getByRole("button", { name: /^Change layout/ });
    await expect(change).toBeDisabled();

    const variant = suggestions.getByRole("button", { name: /aa-77w-2/ });
    await expect(variant).toHaveTextContent("AA 77W · variant 2");
    await userEvent.click(variant);
    await expect(change).toBeEnabled();

    await userEvent.click(assigned);
    await expect(change).toBeDisabled();

    await userEvent.click(variant);
    await userEvent.click(change);
    await expect(args.assign).toHaveBeenCalledWith("aa-77w-2");
  },
};

export const FirstLayout: Story = {
  args: { aircraft: n117nn },
  decorators: [
    withApi({
      aircraftService: {
        fetchCabinLayoutSuggestions: async () => ({
          items: [{ ...aa321, match: LayoutMatch.Exact }],
          total: 1,
        }),
      },
      cabinLayoutService: { list: browsed },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "N117NN has no cabin yet, so its flights get no passenger manifest. Nothing is chosen until Operations pick AA's A321 cabin, then ⌘↵ (Ctrl↵ off Apple devices) assigns it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Assign cabin layout");
    const assign = dialog.getByRole("button", { name: /^Assign layout/ });
    await expect(assign).toBeDisabled();

    await userEvent.click(await dialog.findByRole("button", { name: /aa-321/ }));
    await expect(assign).toBeEnabled();
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(args.assign).toHaveBeenCalledWith("aa-321");
  },
};

export const LookingForLayouts: Story = {
  decorators: [
    withApi({
      aircraftService: { fetchCabinLayoutSuggestions: unanswered },
      cabinLayoutService: { list: browsed },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "The suggestions haven't come back yet. The catalogue can already be browsed.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change cabin layout");
    await expect(dialog.getByText("Looking for matching layouts…")).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: "Browse the whole catalogue" })).toBeEnabled();
    await expect(dialog.getByRole("button", { name: /^Change layout/ })).toBeDisabled();
  },
};

export const BrowsingByAirline: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "N724AN came second-hand with Cathay Pacific's cabin. The catalogue opens on AA's 777-300ERs; Operations change the airline code to CX, pick that cabin and change the layout.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change cabin layout");
    await userEvent.click(dialog.getByRole("button", { name: "Browse the whole catalogue" }));

    const catalogue = sectionUnder(dialog, "Browse the catalogue");
    await expect(catalogue.getByRole("textbox", { name: "Airline code" })).toHaveValue("AA");
    await expect(catalogue.getByRole("textbox", { name: "Aircraft type code" })).toHaveValue("77W");
    await waitFor(() =>
      expect(browsed).toHaveBeenCalledWith({ airlineIata: "AA", aircraftIata: "77W", limit: 24, offset: 0 }),
    );
    await expect(await catalogue.findByText("1–2 of 2")).toBeInTheDocument();

    const airline = catalogue.getByRole("textbox", { name: "Airline code" });
    await userEvent.clear(airline);
    await userEvent.type(airline, "cx");

    await expect(await catalogue.findByText("1–1 of 1")).toBeInTheDocument();
    await expect(browsed).toHaveBeenLastCalledWith({ airlineIata: "CX", aircraftIata: "77W", limit: 24, offset: 0 });

    await userEvent.click(catalogue.getByRole("button", { name: /cx-77w/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Change layout/ }));
    await expect(args.assign).toHaveBeenCalledWith("cx-77w");
  },
};

export const PagingTheCatalogue: Story = {
  parameters: {
    docs: {
      description: {
        story: "With both codes cleared the whole catalogue lists, 24 layouts a page, with Previous and Next.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change cabin layout");
    await userEvent.click(dialog.getByRole("button", { name: "Browse the whole catalogue" }));

    const catalogue = sectionUnder(dialog, "Browse the catalogue");
    await userEvent.clear(catalogue.getByRole("textbox", { name: "Airline code" }));
    await userEvent.clear(catalogue.getByRole("textbox", { name: "Aircraft type code" }));

    await expect(await catalogue.findByText("1–24 of 1284")).toBeInTheDocument();
    await expect(browsed).toHaveBeenLastCalledWith({
      airlineIata: undefined,
      aircraftIata: undefined,
      limit: 24,
      offset: 0,
    });
    await expect(catalogue.getByRole("button", { name: "Previous" })).toBeDisabled();

    await userEvent.click(catalogue.getByRole("button", { name: "Next" }));

    await expect(await catalogue.findByText("25–48 of 1284")).toBeInTheDocument();
    await expect(browsed).toHaveBeenLastCalledWith({
      airlineIata: undefined,
      aircraftIata: undefined,
      limit: 24,
      offset: 24,
    });
    await expect(catalogue.getByRole("button", { name: "Previous" })).toBeEnabled();
  },
};

export const NoIataType: Story = {
  args: { aircraft: businessJet },
  decorators: [
    withApi({
      aircraftService: { fetchCabinLayoutSuggestions: airlineOnlySuggestions },
      cabinLayoutService: { list: browsed },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "A SimBrief import added N737AA as a Boeing 737 BBJ2, a type IATA gives no code. The dialog says so, and only AA's own cabins are suggested.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Assign cabin layout");
    await expect(
      dialog.getByText("Boeing 737 BBJ2 has no IATA type code, so no layout can be matched on aircraft type."),
    ).toBeInTheDocument();

    const suggestions = sectionUnder(dialog, "Suggested for N737AA");
    const ranks = await suggestions.findAllByText(/^Same /);
    await expect(ranks.map((rank) => rank.textContent)).toEqual(["Same airline"]);
    await expect(suggestions.getAllByRole("button", { pressed: false })).toHaveLength(4);

    await userEvent.click(dialog.getByRole("button", { name: "Browse the whole catalogue" }));
    await expect(
      sectionUnder(dialog, "Browse the catalogue").getByRole("textbox", { name: "Aircraft type code" }),
    ).toHaveValue("");
  },
};

export const NothingMatches: Story = {
  decorators: [
    withApi({
      aircraftService: { fetchCabinLayoutSuggestions: async () => ({ items: [], total: 0 }) },
      cabinLayoutService: { list: browsed },
    }),
  ],
  args: { aircraft: n117nn },
  parameters: {
    docs: {
      description: {
        story:
          "The catalogue holds no cabin of the operator's airline or the aircraft's type yet, so the dialog points to browsing it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Assign cabin layout");
    await expect(
      await dialog.findByText(
        "No catalogued layout matches this operator or aircraft type. Browse the catalogue below to pick one anyway.",
      ),
    ).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: /^Assign layout/ })).toBeDisabled();
  },
};

export const CatalogueUnavailable: Story = {
  args: { aircraft: n117nn },
  decorators: [
    withApi({
      aircraftService: { fetchCabinLayoutSuggestions: unavailable },
      cabinLayoutService: { list: unavailable },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Neither the suggestions nor the catalogue could be loaded. Both read as finding nothing, and with nothing to choose the layout can't be assigned.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Assign cabin layout");
    await expect(
      await dialog.findByText(
        "No catalogued layout matches this operator or aircraft type. Browse the catalogue below to pick one anyway.",
      ),
    ).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: "Browse the whole catalogue" }));
    await expect(await dialog.findByText("No layout matches these codes.")).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: /^Assign layout/ })).toBeDisabled();
  },
};

export const KeepingTheLayout: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations changed their mind: Cancel and Escape both close it without assigning anything.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change cabin layout");
    await userEvent.click(await dialog.findByRole("button", { name: /kl-77w/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.assign).not.toHaveBeenCalled();
  },
};
