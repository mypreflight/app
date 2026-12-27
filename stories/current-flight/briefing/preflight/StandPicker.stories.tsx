import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { SelectParkingPositionModal } from "~/features/flight/components/Modal/SelectParkingPositionModal";
import {
  BridgeAvailability,
  FuelingOption,
  GateLocation,
  GroundUnitAvailability,
  NoiseSensitivity,
  ParkingAssistance,
  type ParkingPosition,
  ParkingSpotType,
  StairsBoarding,
} from "~/features/parking-position";
import { UserRole } from "~/features/user/model/user.model";
import { frankfurtRunways, natFlight } from "../../../fixtures/briefing";
import { notamClosures } from "../../../fixtures/closures";
import { frankfurtStand, frankfurtTerminals } from "../../../fixtures/frankfurt";
import { warsawAirport, warsawGround, warsawRecords } from "../../../fixtures/warsawAirportMap";
import { withApi } from "../../../support/api";
import { signedInAs } from "../../../support/auth";
import { openedDialog } from "../../../support/modal";

const frankfurt = natFlight().departureAirport;
const [, terminal2] = frankfurtTerminals;

function stand(name: string, changes: Partial<ParkingPosition>): ParkingPosition {
  return { ...frankfurtStand, id: `stand-${name.replace(/\s+/g, "").toLowerCase()}`, name, ...changes };
}

const remote = {
  bridge: BridgeAvailability.No,
  stairs: StairsBoarding.WithBusTransport,
  gpu: GroundUnitAvailability.Standalone,
  pca: GroundUnitAvailability.No,
  assistance: ParkingAssistance.Marshaller,
  location: GateLocation.Remote,
  fuelingOptions: FuelingOption.Truck,
};

const A26 = stand("A 26", { maxWingspan: 52, coordinates: { latitude: 50.04944, longitude: 8.56698 } });
const B42 = frankfurtStand;
const E2 = stand("E 2", {
  terminalId: terminal2.id,
  maxWingspan: 80,
  coordinates: { latitude: 50.05113, longitude: 8.58897 },
});
const D1 = stand("D 1", { terminalId: terminal2.id, maxWingspan: 36, coordinates: null });
const V155 = stand("V 155", {
  ...remote,
  maxWingspan: 65,
  noiseSensitivity: NoiseSensitivity.Yes,
  coordinates: { latitude: 50.04372, longitude: 8.58052 },
});
const S412 = stand("S 412", {
  ...remote,
  terminalId: "7a0c4d2e-5b19-4f8a-9e63-2d1b8c7f4a05",
  spotType: ParkingSpotType.Cargo,
  stairs: StairsBoarding.No,
  maxWingspan: 80,
  coordinates: { latitude: 50.0329, longitude: 8.5631 },
});

const STANDS = [V155, B42, A26, S412, E2, D1];

function serving(parkingPositions: () => Promise<ParkingPosition[]>, runways = async () => frankfurtRunways) {
  return withApi({
    airportService: { fetchWeather: async () => [], fetchClosures: async () => notamClosures(null) },
    parkingPositionService: { fetchAll: parkingPositions as never },
    terminalService: { fetchAll: async () => frankfurtTerminals as never },
    runwayService: { fetchAll: runways as never },
  });
}

const SET = "Set parking stand";
const SEARCH = "Search by name, terminal or type";

const meta = {
  title: "Current flight/Briefing/Preflight/Stand picker",
  component: SelectParkingPositionModal,
  decorators: [serving(async () => STANDS), signedInAs(UserRole.CabinCrew)],
  args: {
    airport: frankfurt,
    currentSelectionId: B42.id,
    select: fn(),
    cancel: fn(),
  },
  argTypes: {
    airport: { control: false },
    select: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Set and Change on the parking stand of the Briefing's airport cards open this picker: the departure stand until boarding starts, the arrival stand until on-block. The airport's stands sit beside the map, grouped by terminal, each with its boarding, guidance and the largest wingspan it takes, and a search narrows them by name, terminal or type. Picking a stand in the list or on the map marks it in both, and a pick from the list flies the map to it. The Operations flight page opens the same picker. LH82 at Frankfurt.",
      },
    },
  },
} satisfies Meta<typeof SelectParkingPositionModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ChangingTheStand: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "LH82 stands at B42, which is marked. The pilot moves it to E2 in Terminal 2. Stands with no terminal on file come first, under Unassigned, then the terminals in order.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Select parking stand");
    await expect(await dialog.findByRole("radio", { name: /^B42/ })).toBeChecked();

    const legends = dialog
      .getAllByRole("group")
      .flatMap((group) => within(group).queryAllByText(/^(Terminal|Unassigned)/));
    await expect(legends.map((legend) => legend.textContent)).toEqual(["Unassigned", "Terminal 1", "Terminal 2"]);
    await expect(dialog.getByRole("radio", { name: /^B42/ })).toHaveAccessibleName(
      "B42 Gate · Air bridge VDGS · Wingspan up to 65 m",
    );

    await userEvent.click(dialog.getByRole("radio", { name: /^E2/ }));
    await expect(dialog.getByRole("radio", { name: /^B42/ })).not.toBeChecked();
    await userEvent.click(dialog.getByRole("button", { name: SET }));

    await expect(args.select).toHaveBeenCalledWith(E2.id);
  },
};

const warsawStand = (name: string) =>
  warsawRecords.parkingPositions.find((position) => position.name === name)?.id ?? "";

export const PickingOnTheMap: Story = {
  args: { airport: warsawAirport, currentSelectionId: warsawStand("14") },
  decorators: [
    withApi({
      airportService: { fetchWeather: async () => [], fetchClosures: async () => notamClosures(null) },
      parkingPositionService: { fetchAll: async () => warsawRecords.parkingPositions },
      terminalService: { fetchAll: async () => warsawRecords.terminals },
      runwayService: { fetchAll: async () => warsawRecords.runways },
      gateService: { fetchAll: async () => warsawRecords.gates },
    }),
  ],
  beforeEach: () => {
    const { fetch } = window;
    window.fetch = async (input, init) =>
      String(input instanceof Request ? input.url : input).includes("/ground-map")
        ? Response.json(warsawGround)
        : fetch(input, init);

    return () => {
      window.fetch = fetch;
    };
  },
  parameters: {
    docs: {
      description: {
        story:
          "Warsaw on MyPreflight Map, with its taxiways, stand lines and buildings. The map opens on the assigned stand, 14, and the pilot picks its neighbour by clicking the stand's name.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Select parking stand");
    await expect(await dialog.findByRole("radio", { name: /^14 / })).toBeChecked();

    const body = canvasElement.ownerDocument.body;
    const nameOnMap = () =>
      [...body.querySelectorAll<HTMLElement>(".chart-stand-name")].find((name) => name.textContent?.trim() === "15");
    await waitFor(() => expect(nameOnMap()).toBeDefined());
    await expect(body.querySelectorAll(".chart-pavement").length).toBeGreaterThan(0);
    await expect(body.querySelector(".chart-picked-stand")).toHaveTextContent("14");

    nameOnMap()?.click();

    await waitFor(() => expect(dialog.getByRole("radio", { name: /^15 / })).toBeChecked());
    await userEvent.click(dialog.getByRole("button", { name: SET }));
    await expect(args.select).toHaveBeenCalledWith(warsawStand("15"));
  },
};

export const FirstStandWithTheKeyboard: Story = {
  args: { currentSelectionId: null },
  parameters: {
    docs: {
      description: {
        story:
          "No stand is assigned yet, so Set parking stand stays off until one is picked. The pilot picks remote stand V155, reached by bus and noise sensitive, and sets it with ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Select parking stand");
    const remoteStand = await dialog.findByRole("radio", { name: /^V155/ });

    await expect(dialog.getByRole("button", { name: SET })).toBeDisabled();
    await expect(remoteStand).toHaveAccessibleName(
      "V155 Remote · Stairs with bus Marshaller · Wingspan up to 65 m · Noise sensitive",
    );

    await userEvent.click(remoteStand);
    await expect(dialog.getByRole("button", { name: SET })).toBeEnabled();
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(args.select).toHaveBeenCalledWith(V155.id);
  },
};

export const Searching: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The search matches a stand's name, its terminal or whether it is at a gate or remote, ignoring case and spaces. D1 has no position, so its row says it is not on the map.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Select parking stand");
    const search = await dialog.findByRole("textbox", { name: SEARCH });

    await userEvent.type(search, "t2");
    await expect(dialog.getAllByRole("radio").map((radio) => radio.getAttribute("value"))).toEqual([D1.id, E2.id]);
    await expect(dialog.getByRole("radio", { name: /^D1/ })).toHaveAccessibleName(
      "D1 Gate · Air bridge VDGS · Wingspan up to 36 m · Not on map",
    );

    await userEvent.clear(search);
    await userEvent.type(search, "Remote");
    await expect(dialog.getAllByRole("radio").map((radio) => radio.getAttribute("value"))).toEqual([S412.id, V155.id]);

    await userEvent.clear(search);
    await userEvent.type(search, "b 4 2");
    await expect(dialog.getAllByRole("radio")).toHaveLength(1);

    await userEvent.clear(search);
    await userEvent.type(search, "Z69");
    await expect(dialog.getByText("No parking stand matches “Z69”.")).toBeInTheDocument();
  },
};

export const Loading: Story = {
  decorators: [serving(() => new Promise<never>(() => {}))],
  parameters: {
    docs: {
      description: { story: "The stands haven't loaded yet, so nothing can be set." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Select parking stand");
    await expect(dialog.getByRole("status")).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: SET })).toBeDisabled();
  },
};

export const CouldNotLoad: Story = {
  decorators: [serving(async () => Promise.reject({ statusCode: 500 }))],
  parameters: {
    docs: {
      description: { story: "The stands could not be loaded, so the picker says so and nothing can be set." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Select parking stand");
    await expect(
      await dialog.findByText("The parking stands could not be loaded. Close this window and try again."),
    ).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: SET })).toBeDisabled();
    await expect(args.select).not.toHaveBeenCalled();
  },
};

export const NoStands: Story = {
  decorators: [serving(async () => [])],
  parameters: {
    docs: {
      description: { story: "Nobody has added stands for this airport yet, so there is nothing to pick." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Select parking stand");
    await expect(await dialog.findByText("No parking stands are configured for this airport.")).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: SET })).toBeDisabled();
  },
};

export const WithoutRunways: Story = {
  decorators: [
    serving(
      async () => STANDS,
      async () => Promise.reject({ statusCode: 500 }),
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: "The runways could not be loaded. They only draw the map, so the stands can still be picked.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Select parking stand");
    await userEvent.click(await dialog.findByRole("radio", { name: /^A26/ }));
    await userEvent.click(dialog.getByRole("button", { name: SET }));

    await expect(args.select).toHaveBeenCalledWith(A26.id);
  },
};

export const KeepingTheStand: Story = {
  parameters: {
    docs: {
      description: {
        story: "The pilot picks another stand, then thinks better of it: Cancel and Escape close without setting it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Select parking stand");
    await userEvent.click(await dialog.findByRole("radio", { name: /^A26/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(args.cancel).toHaveBeenCalledTimes(2));
    await expect(args.select).not.toHaveBeenCalled();
  },
};
