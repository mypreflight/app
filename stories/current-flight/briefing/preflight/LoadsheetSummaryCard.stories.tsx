import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { ColdChainReasonKind, ColdChainRisk } from "~/features/cargo-manifest/model/cargoManifest.model";
import { FuelAndLoadsheetPanel } from "~/features/flight/components/FuelAndLoadsheet/FuelAndLoadsheetPanel";
import { type FlightLoadsheet, FlightStatus } from "~/features/flight/model/flight.model";
import { type FlightNotoc, NotocStage } from "~/features/notoc/model/notoc.model";
import { natFlight, natLoadsheets } from "../../../fixtures/briefing";
import { aa2021Notoc, freighterLoadsheet, loadingFreighter, natNotoc } from "../../../fixtures/tracking";
import { withApi } from "../../../support/api";
import { atWidth, CARD_WIDTHS } from "../../../support/frames";

const MINUTE = 60_000;
const BRIEFING_COLUMN = 403;

const flight = natFlight(FlightStatus.BoardingFinished);
const preliminary: FlightLoadsheet = {
  ...(natLoadsheets.preliminary as FlightLoadsheet),
  passengers: 296,
  cargo: 8.5,
  payload: 40.3,
  zeroFuelWeight: 208.9,
};

const final: FlightLoadsheet = {
  ...preliminary,
  id: "final",
  revision: 3,
  isFinal: true,
  issuedById: "operations",
  passengers: preliminary.passengers - 4,
  payload: preliminary.payload + 0.88,
  cargo: preliminary.cargo + 1.2,
  zeroFuelWeight: preliminary.zeroFuelWeight + 0.88,
  issuedAt: new Date(Date.now() - 20 * MINUTE),
  finalisedAt: new Date(Date.now() - 20 * MINUTE),
};

const { summary, coldChain } = natNotoc.document;
const [forward, ...others] = summary.compartments;

const finalNotoc: FlightNotoc = {
  ...natNotoc,
  stage: NotocStage.Final,
  document: {
    ...natNotoc.document,
    summary: {
      ...summary,
      cargoKg: summary.cargoKg + 1200,
      deadloadKg: summary.deadloadKg + 1200,
      looseLotCount: 1,
      compartments: [{ ...forward, weightKg: forward.weightKg + 1200 }, ...others],
    },
  },
};

const atRiskNotoc: FlightNotoc = {
  ...natNotoc,
  document: {
    ...natNotoc.document,
    coldChain: coldChain.slice(0, 4).map((assessment, index) => {
      if (index === 1) {
        return {
          ...assessment,
          risk: ColdChainRisk.High,
          enduranceHours: 24,
          exposureHours: 29,
          marginHours: -5,
          reason: { kind: ColdChainReasonKind.EnduranceExceeded },
        };
      }

      return index === 3
        ? {
            ...assessment,
            risk: ColdChainRisk.Elevated,
            marginHours: 9,
            reason: { kind: ColdChainReasonKind.LongConnection, connectionHours: 11 },
          }
        : assessment;
    }),
  },
};

const looseNotoc: FlightNotoc = {
  ...aa2021Notoc,
  document: {
    ...aa2021Notoc.document,
    coldChain: [],
    summary: {
      ...aa2021Notoc.document.summary,
      compartments: [],
      containerCount: 0,
      palletCount: 0,
      looseLotCount: 1,
      cargoKg: 3000,
      deadloadKg: 3000,
    },
  },
};

function serving(notoc: FlightNotoc) {
  return withApi({
    notocService: { fetchByFlightId: async (_, stage) => (stage === NotocStage.Final ? finalNotoc : notoc) },
  });
}

function refusing(statusCode: number) {
  return withApi({ notocService: { fetchByFlightId: () => Promise.reject({ statusCode }) } });
}

const meta = {
  title: "Current flight/Briefing/Preflight/Loadsheet card",
  component: FuelAndLoadsheetPanel,
  decorators: [serving(natNotoc)],
  args: {
    flight,
    loadsheets: { preliminary, final: null },
    fuel: null,
    arrangement: "cards",
  },
  argTypes: {
    flight: { control: false },
    loadsheets: { control: false },
    fuel: { control: false },
    crew: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The loadsheet as a tinted card, beside the Fuel card. Zero fuel weight leads, with two containers on their dollies; two tiles hold the payload and the cargo. Passengers, crew and block fuel are on their own cards. Below them the load in each compartment adds up to the deadload, each bar drawn against the heaviest compartment, and the cold chain lists only the shipments at risk until the pilot opens the rest, riskiest first, the same shipment once with how many there are. The switch reads the preliminary or the final loadsheet and opens on the final once there is one, marking how far each figure moved. The card opens nothing, so its border holds still. On the Operations loadsheet it carries Regenerate manifest and Update, and from 32rem of width the compartments and the shipments at risk sit side by side.",
      },
    },
  },
} satisfies Meta<typeof FuelAndLoadsheetPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PreliminaryLoadsheet: Story = {
  decorators: [atWidth(BRIEFING_COLUMN)],
  parameters: {
    docs: {
      description: {
        story:
          "Before boarding finishes. Every shipment is at low risk, so the cold chain is one line until the pilot opens the list.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Zero fuel weight on the preliminary loadsheet")).toBeInTheDocument();
    await expect(await canvas.findByText("16,338")).toBeInTheDocument();
    await expect(canvas.getByText("Cargo 8,500 kg and baggage 7,838 kg, in 20 containers")).toBeInTheDocument();
    await expect(canvas.getByText("10 shipments, all low risk")).toBeInTheDocument();
    await expect(canvas.queryByText("Paintings, crated")).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Show all 10 shipments" }));

    await expect(canvas.getByText("Paintings, crated")).toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Hide shipments" }));

    await expect(canvas.queryByText("Paintings, crated")).not.toBeInTheDocument();
  },
};

export const FinalLoadsheet: Story = {
  decorators: [atWidth(BRIEFING_COLUMN)],
  args: { loadsheets: { preliminary, final } },
  parameters: {
    docs: {
      description: {
        story: "Four passengers fewer and 1.2 t more cargo than planned. Each weight says how far it moved.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText("17,538")).toBeInTheDocument();
    await expect(canvas.getByText("1.20 t more than the preliminary loadsheet")).toBeInTheDocument();
    await expect(canvas.getByText(/Rev 3, issued on .*by Operations/)).toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Preliminary" }));

    await expect(await canvas.findByText("16,338")).toBeInTheDocument();
    await expect(canvas.queryByText("1.20 t more than the preliminary loadsheet")).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Final" }));
  },
};

export const ColdChainAtRisk: Story = {
  decorators: [atWidth(BRIEFING_COLUMN), serving(atRiskNotoc)],
  parameters: {
    docs: {
      description: {
        story:
          "One shipment runs out of cooling before it arrives and another waits long at the transfer. Only those two are listed, each with its reason, until the pilot opens the rest; it stays advice and stops nothing.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText("4 shipments, 1 at high risk and 1 at elevated risk")).toBeInTheDocument();
    await expect(canvas.getByText(/Exposure of 29 h exceeds the 24 h endurance/)).toBeInTheDocument();
    await expect(canvas.getAllByText(/margin$/)).toHaveLength(2);

    await userEvent.click(canvas.getByRole("button", { name: "Show all 4 shipments" }));

    await expect(canvas.getAllByText(/margin$/)).toHaveLength(4);

    await userEvent.click(canvas.getByRole("button", { name: "Show only shipments at risk" }));

    await expect(canvas.getAllByText(/margin$/)).toHaveLength(2);
  },
};

export const Freighter: Story = {
  args: {
    flight: loadingFreighter(),
    loadsheets: { preliminary: freighterLoadsheet, final: null },
  },
  decorators: [atWidth(BRIEFING_COLUMN), serving(aa2021Notoc)],
  parameters: {
    docs: {
      description: {
        story: "A cargo flight loads its main deck and carries dry ice in the first compartment.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText("Main deck 6")).toBeInTheDocument();
    await expect(canvas.getByText("900 kg")).toBeInTheDocument();
    await expect(canvas.getByText("Cargo 14,900 kg, in 4 containers and 3 pallets")).toBeInTheDocument();
  },
};

export const WithoutCompartments: Story = {
  args: Freighter.args,
  decorators: [atWidth(BRIEFING_COLUMN), serving(looseNotoc)],
  parameters: {
    docs: {
      description: {
        story: "An aircraft without a curated hold reports its load as a whole, so there is nothing to spread.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText("This load is reported without compartments.")).toBeInTheDocument();
    await expect(canvas.getByText("Cargo 3,000 kg, in 1 loose lot")).toBeInTheDocument();
  },
};

export const OperationsLoadsheet: Story = {
  args: {
    arrangement: "cards",
    canEditPreliminary: true,
    onEditPreliminary: fn(),
    onRegeneratePreliminary: fn(),
  },
  decorators: [atWidth(CARD_WIDTHS.desktop)],
  parameters: {
    docs: {
      description: {
        story: "On the Operations loadsheet the card is twice as wide and carries the two actions on its loadsheet.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Update" }));
    await expect(args.onEditPreliminary).toHaveBeenCalledOnce();
    await userEvent.click(canvas.getByRole("button", { name: "Regenerate manifest" }));
    await expect(args.onRegeneratePreliminary).toHaveBeenCalledOnce();
    await expect(await canvas.findByText("16,338")).toBeInTheDocument();
  },
};

export const OperationsWithoutLoadsheet: Story = {
  decorators: [atWidth(BRIEFING_COLUMN)],
  args: {
    loadsheets: { preliminary: null, final: null },
    canEditPreliminary: true,
    onEditPreliminary: fn(),
    onRegeneratePreliminary: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("No loadsheet has been issued yet.")).toBeInTheDocument();
    await expect(canvas.queryByRole("button", { name: "Regenerate manifest" })).not.toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Fill" }));
    await expect(args.onEditPreliminary).toHaveBeenCalledOnce();
  },
};

export const NoNotification: Story = {
  decorators: [atWidth(BRIEFING_COLUMN), refusing(404)],
  parameters: {
    docs: {
      description: {
        story: "The load comes from the notification to captain. A flight without one shows the figures alone.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Payload")).toBeInTheDocument();
    await expect(canvas.queryByText("Load in compartments")).not.toBeInTheDocument();
  },
};

export const LoadFailed: Story = {
  decorators: [atWidth(BRIEFING_COLUMN), refusing(500)],
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByRole("alert")).toHaveTextContent("Reload the page to try again.");
  },
};

export const Phone: Story = {
  args: { loadsheets: { preliminary, final } },
  decorators: [atWidth(CARD_WIDTHS.phone)],
};
