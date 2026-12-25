import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AirportBriefingMap } from "~/features/airport/components/Briefing/AirportBriefingMap";
import { toAirportMap } from "~/features/airport-map/model/mapper/airportMap.mapper";
import { NO_GROUND_DETAIL } from "~/features/ground-detail/model/groundDetail.model";
import { between, closed, closure, NOTHING_CLOSED, source } from "../../fixtures/closures";
import {
  warsawAirport,
  warsawMap,
  warsawRecords,
  warsawTaxiwaysOnlyMap,
  warsawTerminalBuildingMap,
  warsawTerminalBuildingRecords,
} from "../../fixtures/warsawAirportMap";

const byDesignator = (designator: string) =>
  warsawRecords.runways.find((runway) => runway.designator === designator)?.id ?? "";

const everyElement = (canvasElement: HTMLElement, selector: string) => canvasElement.querySelectorAll(selector);

async function zoomOnce(canvasElement: HTMLElement, zoom: () => void) {
  const pane = canvasElement.querySelector<HTMLElement>(".leaflet-map-pane") as HTMLElement;
  zoom();
  await waitFor(() => expect(pane).toHaveClass("leaflet-zoom-anim"));
  await waitFor(() => expect(pane).not.toHaveClass("leaflet-zoom-anim"));
}

async function zoomBy(canvasElement: HTMLElement, name: "Zoom in" | "Zoom out", steps: number) {
  const button = within(canvasElement).getByRole("button", { name });
  for (let step = 0; step < steps; step += 1) {
    await zoomOnce(canvasElement, () => button.click());
  }
}

async function zoomToTerminal(canvasElement: HTMLElement, steps: number) {
  const map = canvasElement.querySelector<HTMLElement>(".leaflet-container") as HTMLElement;
  for (let step = 0; step < steps; step += 1) {
    const [box] = [...everyElement(canvasElement, ".airport-terminals-layer path")]
      .map((path) => path.getBoundingClientRect())
      .sort((a, b) => b.width * b.height - a.width * a.height);
    await zoomOnce(canvasElement, () => {
      map.dispatchEvent(
        new MouseEvent("dblclick", {
          bubbles: true,
          cancelable: true,
          clientX: box.left + box.width / 2,
          clientY: box.top + box.height / 2,
        }),
      );
    });
  }
}

function scrollIn(canvasElement: HTMLElement, notches: number) {
  const map = canvasElement.querySelector<HTMLElement>(".leaflet-container") as HTMLElement;
  const { left, top, width, height } = map.getBoundingClientRect();
  for (let notch = 0; notch < notches; notch += 1) {
    map.dispatchEvent(
      new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        deltaY: -100,
        clientX: left + width / 2,
        clientY: top + height / 2,
      }),
    );
  }
}

const runwayWidth = (canvasElement: HTMLElement) =>
  everyElement(canvasElement, "path.rw-surface")[0].getBoundingClientRect().width;

const framesPassed = async (count: number) => {
  for (let frame = 0; frame < count; frame += 1) await new Promise(requestAnimationFrame);
};

async function chartDrawn(canvasElement: HTMLElement) {
  await waitFor(() => expect(everyElement(canvasElement, ".chart-pavement").length).toBeGreaterThan(0));
}

function MapThatLoads(props: ComponentProps<typeof AirportBriefingMap>) {
  const [isLoaded, setIsLoaded] = useState(false);
  return (
    <>
      <button type="button" className="sr-only" onClick={() => setIsLoaded(true)}>
        Finish loading
      </button>
      <AirportBriefingMap {...props} groundMap={isLoaded ? warsawMap : null} />
    </>
  );
}

async function onSheetsOnly(canvasElement: HTMLElement) {
  const sheets = "[class*='sheet-pane']";
  await expect(everyElement(canvasElement, `${sheets} > svg`)).toHaveLength(3);
  await expect(everyElement(canvasElement, `.leaflet-pane:not(${sheets}) > svg[width] path`)).toHaveLength(0);
}

const meta = {
  title: "Library/Airport briefing/MyPreflight Map",
  component: AirportBriefingMap,
  decorators: [
    (Story) => (
      <div className="h-[44rem] w-[60rem] overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
        <Story />
      </div>
    ),
  ],
  args: {
    ...warsawRecords,
    airport: warsawAirport,
    groundMap: warsawMap,
    runwaysInUse: { arrival: [byDesignator("33")], departure: [byDesignator("29")] },
    hasAtis: true,
    closures: NOTHING_CLOSED,
    wind: { direction: 300, speed: 8 },
    standNote: null,
    assignedStand: null,
    flightRunways: [],
    isExpanded: false,
    onToggleExpand: fn(),
  },
  parameters: {
    docs: {
      description: {
        component: `
The briefing map at an airport whose ground detail Operations have imported from OpenStreetMap: taxiways with their
names and holding positions, aprons, buildings, stand lines, jet bridges, approach lights, PAPIs, windsocks, stopways
and navaids, over the runways, terminals, stands and gates the map always had. What is drawn follows the zoom. Far out
only the runways are left, with the airport's code and name under them; then its outline; with the whole airport in
view the ground and the buildings; then taxiway names, and closest in the stand and gate names. The zoom has no steps.
Everything the briefing map does still works on it: the four layers, the stand and runway popups, the pilot's own stand
and runways, and the wind. An airport without
imported ground detail is drawn the same way from its own records, and until the airport is ready the map shows none.
`,
      },
    },
  },
} satisfies Meta<typeof AirportBriefingMap>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WholeAirport: Story = {
  play: async ({ canvasElement }) => {
    await chartDrawn(canvasElement);
    await onSheetsOnly(canvasElement);
    await expect(everyElement(canvasElement, ".chart-building").length).toBeGreaterThan(0);
    await expect(everyElement(canvasElement, ".chart-stand-name")).toHaveLength(0);
    await expect(everyElement(canvasElement, ".chart-far-label")).toHaveLength(1);
    await expect(getComputedStyle(everyElement(canvasElement, ".leaflet-chart-far-label-pane")[0]).opacity).toBe("0");
  },
};

export const WheelGlidesToRest: Story = {
  parameters: {
    docs: {
      description: {
        story: "A scroll starts the zoom gently and it glides on for a moment, then stays where it came to rest.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await chartDrawn(canvasElement);
    const start = runwayWidth(canvasElement);
    scrollIn(canvasElement, 4);
    await framesPassed(3);
    const underWay = runwayWidth(canvasElement);
    await expect(underWay).toBeGreaterThan(start);
    await waitFor(() => expect(runwayWidth(canvasElement)).toBeGreaterThan(underWay * 1.05));
    await framesPassed(60);
    const atRest = runwayWidth(canvasElement);
    await framesPassed(10);
    await expect(runwayWidth(canvasElement)).toBeCloseTo(atRest, 1);
  },
};

export const PressStopsTheGlide: Story = {
  parameters: {
    docs: {
      description: { story: "Pressing the map takes hold of it: the zoom stops at once, wherever it has got to." },
    },
  },
  play: async ({ canvasElement }) => {
    await chartDrawn(canvasElement);
    const map = canvasElement.querySelector(".leaflet-container") as HTMLElement;
    const start = runwayWidth(canvasElement);
    scrollIn(canvasElement, 8);
    await framesPassed(3);
    map.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    const held = runwayWidth(canvasElement);
    await expect(held).toBeGreaterThan(start);
    await framesPassed(5);
    await expect(runwayWidth(canvasElement)).toBeCloseTo(held, 1);
  },
};

export const ClosedGround: Story = {
  args: {
    runwaysInUse: { arrival: [byDesignator("33")], departure: [byDesignator("33")] },
    closures: {
      closures: [
        closure("11", "NOTAM A5501/26"),
        closure("29", "NOTAM A5501/26"),
        closure("S1", "ATIS K"),
        closure("S1", "NOTAM A5504/26"),
        closure("A", "NOTAM A5505/26", between("N3", "S3")),
        closure("N2", "ATIS K", { isLimited: true, maxWingspan: 36 }),
        closure("W", "NOTAM A5506/26", { isCertain: false, schedule: "LAST FULL WEEK OF THE MONTH" }),
      ],
      unread: [source("NOTAM A5507/26")],
      isMissingNotams: false,
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          "Runway 11/29 and taxiway S1 are closed, so their pavement is red under the paint and the letters, which stay. What the map can't colour is counted under the layers and listed on demand: a stretch of a taxiway the map doesn't have, a closure for wide wings only, one whose hours nobody can read, and a NOTAM the rules couldn't read. A click on closed pavement, or on its letter, outlines what is closed and opens a popup that names who closes it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await chartDrawn(canvasElement);
    await expect(everyElement(canvasElement, "path.rw-surface--closed")).toHaveLength(1);
    await expect(everyElement(canvasElement, ".chart-pavement--closed").length).toBeGreaterThan(0);
    const more = canvas.getByRole("button", { name: "4 closures not on the map" });
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(more);
    const list = canvas.getByRole("region", { name: "Closures not on the map" });
    await expect(list).toHaveTextContent("Taxiway AClosed between N3 and S3NOTAM A5505/26");
    await expect(list).toHaveTextContent("Taxiway N2Closed to wingspans over 36 mATIS K");
    await expect(list).toHaveTextContent("Taxiway WMay be closed, LAST FULL WEEK OF THE MONTHNOTAM A5506/26");
    await expect(list).toHaveTextContent("NOTAM A5507/26Closes something the map can't show.");
    await userEvent.click(more);
    await zoomBy(canvasElement, "Zoom in", 1);
    const letter = await waitFor(() => {
      const found = [...canvasElement.querySelectorAll<HTMLElement>(".chart-taxiway-plate")].find(
        (plate) => plate.textContent === "S1",
      );
      expect(found).toBeDefined();
      return found as HTMLElement;
    });
    letter.click();
    const popup = await canvas.findByRole("region", { name: "Taxiway S1" });
    await expect(popup).toHaveTextContent("ClosedATIS KNOTAM A5504/26");
    await expect(everyElement(canvasElement, "path.chart-closed-outline").length).toBeGreaterThan(0);
    await userEvent.click(within(popup).getByRole("button", { name: "Close taxiway details" }));
    await waitFor(() => expect(canvas.queryByRole("region", { name: "Taxiway S1" })).toBeNull());
    await expect(everyElement(canvasElement, "path.chart-closed-outline")).toHaveLength(0);
    const { x, y, width, height } = letter.getBoundingClientRect();
    everyElement(canvasElement, ".chart-closed-taxiways-layer path.chart-closed-hit")[0].dispatchEvent(
      new MouseEvent("click", { bubbles: true, clientX: x + width / 2, clientY: y + height / 2 }),
    );
    await waitFor(() => expect(canvas.getByRole("region", { name: "Taxiway S1" })).toBeVisible());
  },
};

export const TaxiwayClosedInPart: Story = {
  args: { closures: closed(closure("S3", "NOTAM A5502/26", between("A3", "D2"))) },
  parameters: {
    docs: {
      description: {
        story:
          "S3 is closed between A3 and D2. OpenStreetMap holds S3 in two pieces: only the stretch between the two taxiways is red, and S3's letter sits on it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await chartDrawn(canvasElement);
    const drawn = (selector: string) =>
      [...everyElement(canvasElement, selector)].map((shape) => (shape as SVGPathElement).getBBox());
    await waitFor(() => expect(drawn(".chart-pavement--closed").length).toBeGreaterThan(0));
    const across = (boxes: DOMRect[]) =>
      Math.max(...boxes.map(({ x, width }) => x + width)) - Math.min(...boxes.map(({ x }) => x));
    await expect(across(drawn(".chart-pavement--closed"))).toBeLessThan(across(drawn(".chart-pavement")) / 5);
    await expect(within(canvasElement).queryByRole("region", { name: "Closures not on the map" })).toBeNull();
    await zoomBy(canvasElement, "Zoom in", 1);
    await waitFor(() => expect(everyElement(canvasElement, ".chart-taxiway-plate").length).toBeGreaterThan(0));
    const letters = [...everyElement(canvasElement, ".chart-taxiway-plate")].map((plate) => plate.textContent);
    await expect(letters).toContain("S3");
  },
};

export const FarOut: Story = {
  args: { assignedStand: { end: "departure", parkingPositionId: warsawRecords.parkingPositions[0]?.id ?? null } },
  parameters: {
    docs: {
      description: {
        story:
          "Zoomed far out, only the runways are left, with the airport's code and name under them. The pilot's own stand goes with the taxiways.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await chartDrawn(canvasElement);
    await waitFor(() => expect(canvasElement.querySelector(".map-your-stand")).toBeVisible());
    await zoomBy(canvasElement, "Zoom out", 3);
    const style = (selector: string) => getComputedStyle(everyElement(canvasElement, selector)[0]);
    await waitFor(() => expect(style(".leaflet-chart-far-label-pane").opacity).toBe("1"));
    await expect(style(".chart-taxiways-layer").opacity).toBe("0");
    await expect(canvasElement.querySelector(".map-your-stand")).not.toBeVisible();
    await expect(everyElement(canvasElement, ".chart-far-label")[0]).toHaveTextContent("EPWAWarsaw Chopin");
  },
};

export const TaxiwayNames: Story = {
  parameters: {
    docs: {
      description: { story: "Two steps in, the taxiways carry their names; a name clicked marks the whole taxiway." },
    },
  },
  play: async ({ canvasElement }) => {
    await chartDrawn(canvasElement);
    await zoomBy(canvasElement, "Zoom in", 2);
    await waitFor(() => expect(everyElement(canvasElement, ".chart-taxiway-plate").length).toBeGreaterThan(3));
    await expect(everyElement(canvasElement, "path.chart-stop").length).toBeGreaterThan(0);
    const plate = everyElement(canvasElement, ".chart-taxiway-plate")[0] as HTMLElement;
    plate.click();
    await waitFor(() => expect(everyElement(canvasElement, ".chart-taxiway-plate--active").length).toBeGreaterThan(0));
    await expect(everyElement(canvasElement, "path.chart-taxiway--active")[0]).not.toHaveAttribute("d", "M0 0");
  },
};

export const Stands: Story = {
  args: {
    renderStandActions: (stand) => (
      <button type="button" className="w-full text-sm font-medium">
        Set {stand.name} as arrival stand
      </button>
    ),
  },
  parameters: {
    docs: {
      description: {
        story:
          "At the terminal the stands carry their names and lead-in lines, and the Gates layer adds the gate plates. A stand's name clicked opens the same popup as before, with the page's actions.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await chartDrawn(canvasElement);
    await zoomToTerminal(canvasElement, 4);
    await waitFor(() => expect(everyElement(canvasElement, ".chart-stand-name").length).toBeGreaterThan(0));
    await expect(everyElement(canvasElement, "path.chart-stand-line").length).toBeGreaterThan(0);
    await expect(everyElement(canvasElement, ".chart-gate-plate")).toHaveLength(0);
    await userEvent.click(canvas.getByRole("button", { name: "Gates" }));
    await waitFor(() => expect(everyElement(canvasElement, ".chart-gate-plate").length).toBeGreaterThan(0));
    const names = [...everyElement(canvasElement, ".chart-stand-name")] as HTMLElement[];
    const frame = canvasElement.querySelector(".leaflet-container")?.getBoundingClientRect() as DOMRect;
    const stand = names.find((name) => {
      const box = name.getBoundingClientRect();
      return box.left > frame.left + 200 && box.right < frame.right - 200 && box.top > frame.top + 300;
    }) as HTMLElement;
    const { textContent } = stand;
    stand.click();
    const popup = await canvas.findByRole("region", { name: new RegExp(`^Stand ${textContent}`) });
    await waitFor(() => expect(popup).toBeVisible());
    await expect(
      within(popup).getByRole("button", { name: new RegExp(`Set ${textContent} as arrival stand`) }),
    ).toBeVisible();
  },
};

export const ApproachRunway: Story = {
  args: {
    flightRunways: [{ end: "arrival", runwayId: byDesignator("33") }],
  },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot arrives on 33, which has a localizer, so its barb points along the approach with the course, the identifier and the frequency. It is green because the ATIS lands on 33. It goes away with the Runways layer.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await chartDrawn(canvasElement);
    await waitFor(() => expect(everyElement(canvasElement, "path.chart-ils--in-use")).toHaveLength(2));
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Runways" }));
    await waitFor(() => expect(everyElement(canvasElement, "path.chart-ils")).toHaveLength(0));
  },
};

export const ApproachRunwayClosed: Story = {
  args: {
    flightRunways: [{ end: "arrival", runwayId: byDesignator("33") }],
    closures: closed(closure("15", "NOTAM A5501/26"), closure("33", "NOTAM A5501/26")),
  },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot arrives on 33 and the ATIS lands on it, but a NOTAM closes it: the runway and its barb are red.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await chartDrawn(canvasElement);
    await waitFor(() => expect(everyElement(canvasElement, "path.chart-ils--closed")).toHaveLength(2));
    await expect(everyElement(canvasElement, "path.rw-surface--closed")).toHaveLength(1);
  },
};

export const LayersHidden: Story = {
  parameters: {
    docs: { description: { story: "With every layer off the taxiways, aprons and buildings are what is left." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await chartDrawn(canvasElement);
    await zoomToTerminal(canvasElement, 4);
    await waitFor(() => expect(everyElement(canvasElement, ".chart-stand-name").length).toBeGreaterThan(0));
    for (const name of ["Runways", "Terminals", "Stands"]) {
      await userEvent.click(canvas.getByRole("button", { name }));
    }
    await waitFor(() => expect(everyElement(canvasElement, ".chart-stand-name")).toHaveLength(0));
    await expect(everyElement(canvasElement, ".chart-terminal-name")).toHaveLength(0);
    await expect(everyElement(canvasElement, "path.rw-surface")).toHaveLength(0);
    await expect(everyElement(canvasElement, ".airport-terminals-layer path")).toHaveLength(0);
    await expect(everyElement(canvasElement, ".chart-pavement").length).toBeGreaterThan(0);
  },
};

export const TerminalBuilding: Story = {
  args: { ...warsawTerminalBuildingRecords, groundMap: warsawTerminalBuildingMap },
  parameters: {
    docs: {
      description: {
        story:
          "A terminal building with no name and no stand of its own isn't in the airport's list of terminals. The map draws it like one, without a name, and the Terminals switch hides it with the others.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const building = ".chart-buildings-layer path.terminal-polygon";
    await chartDrawn(canvasElement);
    await expect(everyElement(canvasElement, building)).toHaveLength(1);
    await expect(getComputedStyle(everyElement(canvasElement, building)[0]).fill).toBe(
      getComputedStyle(everyElement(canvasElement, ".airport-terminals-layer path")[0]).fill,
    );
    await userEvent.click(canvas.getByRole("button", { name: "Terminals" }));
    await waitFor(() => expect(everyElement(canvasElement, building)).toHaveLength(0));
    await expect(everyElement(canvasElement, "path.chart-building").length).toBeGreaterThan(0);
  },
};

export const TaxiwaysOnly: Story = {
  args: { groundMap: warsawTaxiwaysOnlyMap },
  parameters: {
    docs: {
      description: { story: "Where OpenStreetMap maps the taxiways and nothing else, the map draws what there is." },
    },
  },
  play: async ({ canvasElement }) => {
    await chartDrawn(canvasElement);
    await zoomToTerminal(canvasElement, 4);
    await waitFor(() => expect(everyElement(canvasElement, ".chart-stand-name").length).toBeGreaterThan(0));
    await expect(everyElement(canvasElement, "path.chart-building:not([d='M0 0'])")).toHaveLength(0);
  },
};

export const NoGroundDetail: Story = {
  args: { groundMap: toAirportMap(NO_GROUND_DETAIL, warsawRecords) },
  parameters: {
    docs: {
      description: {
        story:
          "Where nothing is imported from OpenStreetMap, or it can't be read, the same map draws the airport's runways, terminals, stands and gates.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(everyElement(canvasElement, "path.rw-surface").length).toBeGreaterThan(0));
    await onSheetsOnly(canvasElement);
    await zoomToTerminal(canvasElement, 4);
    await waitFor(() => expect(everyElement(canvasElement, ".chart-stand-name").length).toBeGreaterThan(0));
    await expect(everyElement(canvasElement, "path.chart-taxiway")).toHaveLength(0);
  },
};

export const ArrivesLater: Story = {
  args: { groundMap: null },
  render: (args) => <MapThatLoads {...args} />,
  parameters: {
    docs: {
      description: {
        story: "Until the airport is ready to draw, the map shows no airport at all; then it appears whole, in place.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const map = await waitFor(() => {
      const found = canvasElement.querySelector(".leaflet-container");
      expect(found).not.toBeNull();
      return found;
    });
    await expect(everyElement(canvasElement, ".leaflet-pane path")).toHaveLength(0);
    await expect(everyElement(canvasElement, ".leaflet-marker-icon")).toHaveLength(0);
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Finish loading" }));
    await chartDrawn(canvasElement);
    await expect(canvasElement.querySelector(".leaflet-container")).toBe(map);
    await onSheetsOnly(canvasElement);
  },
};

export const UnderAPanel: Story = {
  args: { coveredStart: 400, onToggleExpand: undefined },
  parameters: {
    docs: {
      description: {
        story:
          "On an airport's page the map lies under the panel with the airport's information. The airport is fitted and the switches stand beside the 400 px it covers.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await chartDrawn(canvasElement);
    const map = everyElement(canvasElement, ".leaflet-container")[0].getBoundingClientRect();
    const starts = [...everyElement(canvasElement, ".chart-pavement")].map((path) => path.getBoundingClientRect().left);
    await expect(Math.min(...starts)).toBeGreaterThan(map.left + 400);
    const layers = within(canvasElement).getByRole("group", { name: "Map layers" });
    await expect(layers.getBoundingClientRect().left).toBeGreaterThan(map.left + 400);
    await expect(within(canvasElement).queryByRole("button", { name: "Widen the map" })).not.toBeInTheDocument();
  },
};
