import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AirportBriefingMap } from "~/features/airport/components/Briefing/AirportBriefingMap";
import { toAirportMap } from "~/features/airport-map/model/mapper/airportMap.mapper";
import { NO_GROUND_DETAIL } from "~/features/ground-detail/model/groundDetail.model";
import {
  frankfurtLayoutGates,
  frankfurtLayoutRunways,
  frankfurtLayoutStands,
  frankfurtLayoutTerminals,
  frankfurtWithOutline,
} from "../../fixtures/airportBriefing";
import { closed, closure, NOTHING_CLOSED } from "../../fixtures/closures";
import { closeMapFilters, openedMapFilters, turnOffOnMap } from "../../support/mapFilters";

const frankfurtMap = toAirportMap(NO_GROUND_DETAIL, {
  runways: frankfurtLayoutRunways,
  terminals: frankfurtLayoutTerminals,
  parkingPositions: frankfurtLayoutStands,
  gates: frankfurtLayoutGates,
});

const SHOWN_CLOSE_UP = "close up";

const byDesignator = (designator: string) =>
  frankfurtLayoutRunways.find((runway) => runway.designator === designator)?.id ?? "";

function runwayEnd(canvasElement: HTMLElement, designator: string): HTMLElement | null {
  return (
    [...canvasElement.querySelectorAll<HTMLElement>(".map-runway-end")].find(
      (end) => end.querySelector(".map-runway-end__designator")?.textContent === designator,
    ) ?? null
  );
}

async function zoomOnce(canvasElement: HTMLElement, zoom: () => void) {
  const pane = canvasElement.querySelector<HTMLElement>(".leaflet-map-pane") as HTMLElement;
  zoom();
  await waitFor(() => expect(pane).toHaveClass("leaflet-zoom-anim"));
  await waitFor(() => expect(pane).not.toHaveClass("leaflet-zoom-anim"));
}

async function zoomUntilStands(canvasElement: HTMLElement, zoom: () => void) {
  const stands = (await openedMapFilters(canvasElement)).getByRole("checkbox", { name: "Stands" });
  for (let step = 0; step < 8 && stands.hasAttribute("aria-describedby"); step += 1) {
    await zoomOnce(canvasElement, zoom);
  }
  await waitFor(() => expect(stands).not.toHaveAttribute("aria-describedby"));
  await closeMapFilters(canvasElement);
}

async function zoomToStands(canvasElement: HTMLElement) {
  const zoomIn = within(canvasElement).getByRole("button", { name: "Zoom in" });
  await zoomUntilStands(canvasElement, () => zoomIn.click());
}

async function zoomToTerminal(canvasElement: HTMLElement) {
  const map = canvasElement.querySelector<HTMLElement>(".leaflet-container") as HTMLElement;
  await zoomUntilStands(canvasElement, () => {
    const [box] = [...canvasElement.querySelectorAll(".airport-terminals-layer path")]
      .map((path) => path.getBoundingClientRect())
      .sort((a, b) => b.width * b.height - a.width * a.height);
    doubleClickAt(map, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  });
}

type ScreenPoint = {
  x: number;
  y: number;
};

function runwayMiddle(canvasElement: HTMLElement, first: string, second: string): ScreenPoint {
  const [a, b] = [first, second].map((designator) => {
    const box = runwayEnd(canvasElement, designator)?.getBoundingClientRect();
    return { x: ((box?.left ?? 0) + (box?.right ?? 0)) / 2, y: ((box?.top ?? 0) + (box?.bottom ?? 0)) / 2 };
  });

  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function doubleClickAt(map: HTMLElement, point: ScreenPoint) {
  map.dispatchEvent(
    new MouseEvent("dblclick", { bubbles: true, cancelable: true, clientX: point.x, clientY: point.y }),
  );
}

function middleOf(element: Element | null) {
  const { x, y, width, height } = (element as Element).getBoundingClientRect();
  return { clientX: x + width / 2, clientY: y + height / 2 };
}

const meta = {
  title: "Library/Airport briefing/Briefing map",
  component: AirportBriefingMap,
  decorators: [
    (Story) => (
      <div className="h-[32rem] w-[40rem] overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
        <Story />
      </div>
    ),
  ],
  args: {
    airport: frankfurtWithOutline,
    runways: frankfurtLayoutRunways,
    terminals: frankfurtLayoutTerminals,
    groundMap: frankfurtMap,
    runwaysInUse: { arrival: [byDesignator("25L")], departure: [byDesignator("25C"), byDesignator("18")] },
    hasAtis: true,
    closures: closed(closure("07L", "ATIS K"), closure("25R", "ATIS K")),
    wind: { direction: 240, speed: 8 },
    standNote: "Your stand: V155",
    assignedStand: { end: "departure", parkingPositionId: frankfurtLayoutStands[0]?.id ?? null },
    flightRunways: [],
    isExpanded: false,
    onToggleExpand: fn(),
  },
  parameters: {
    docs: {
      description: {
        component: `
The airport drawn from its outline, runways and terminals and framed on the whole outline. The runways are asphalt
with their paint: threshold stripes by width, touchdown zone bars and aiming points, and yellow chevrons over a
displaced threshold. Each mark is drawn as stripes once a stripe is wide enough on screen to read, as one block
before that, and not at all when even the block is too small, so from far out a runway shows its white threshold caps
and any yellow displaced section. Past each end an oval, turned to point along that end's course, names it and its
magnetic course: green with a light green outline for a runway the ATIS puts in use, maroon otherwise, and grey for
every end while no ATIS is on hand. A runway the ATIS or a NOTAM closes has maroon ovals and red pavement. Ovals and lengths grow with the runway; an end out of view keeps its oval on the runway at the map's edge,
and each length sits on the visible part clear of the other runways and labels. The zoom sits in the bottom right corner with
the Filters above it, as on MyPreflight Maps: a tile for each layer with how many of them the airport has, and one for the
red of what the NOTAMs close. Green chevrons show which way
the traffic goes on the runways in use, and the map turns under two fingers or a drag with Ctrl held. In the bottom left are
the pilot's stand and the wind. Stands and gates show from stand level (zoom 16), because an airport like Frankfurt has
hundreds; their tiles there say so until then. Clicking a stand opens its popup, with the page's actions under it. The expand button widens the map across its own row; the page
decides what that means.
`,
      },
    },
  },
} satisfies Meta<typeof AirportBriefingMap>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Framed: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(runwayEnd(canvasElement, "25L")).toHaveTextContent(/^25L\d{3}°$/));
    await expect(canvas.getByText("Your stand: V155")).toBeVisible();
    const filters = await openedMapFilters(canvasElement);
    await expect(filters.getByRole("checkbox", { name: "Stands" })).toHaveAccessibleDescription(SHOWN_CLOSE_UP);
    await closeMapFilters(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Widen the map" }));
    await expect(args.onToggleExpand).toHaveBeenCalled();
  },
};

export const YourStand: Story = {
  args: {
    initialLayers: ["runways", "terminals"],
  },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot's own stand is a pin with its name and ARR or DEP, shown at every zoom and with Stands off in the Filters; it opens the stand's popup.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const name = frankfurtLayoutStands[0]?.name ?? "";
    const pin = await waitFor(() => {
      const found = canvasElement.querySelector<HTMLElement>(".leaflet-marker-icon[title^='Your departure stand']");
      expect(found).not.toBeNull();
      return found as HTMLElement;
    });
    await expect(pin).toHaveTextContent("DEP");
    await expect(canvasElement.querySelectorAll(".chart-stand-name")).toHaveLength(0);
    pin.click();
    const popup = await within(canvasElement).findByRole("region", { name: new RegExp(`^Stand ${name}`) });
    await waitFor(() => expect(popup).toBeVisible());
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Close stand details" }));
  },
};

export const FlightRunway: Story = {
  args: {
    flightRunways: [{ end: "departure", runwayId: byDesignator("07C") }],
  },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot departs from 07C, which ATIS K doesn't use for departures, so the whole runway is tinted orange under its paint, inside an orange outline as thin as the in-use ones.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll("path.rw-surface--flight")).toHaveLength(1));
    await expect(canvasElement.querySelectorAll("path.rw-status--flight")).toHaveLength(1);
    await expect(canvasElement.querySelectorAll("path.rw-surface--confirmed")).toHaveLength(0);
  },
};

export const FlightRunwayInAtis: Story = {
  args: {
    flightRunways: [{ end: "departure", runwayId: byDesignator("25C") }],
  },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot departs from 25C, which ATIS K also gives for departures, so the whole runway is tinted the strongest green under its paint and keeps the in-use outline.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelectorAll("path.rw-surface--confirmed")).toHaveLength(1));
    await expect(canvasElement.querySelectorAll("path.rw-surface--flight")).toHaveLength(0);
    await expect(canvasElement.querySelectorAll("path.rw-status--flight")).toHaveLength(0);
  },
};

export const FlightRunwayClosed: Story = {
  args: {
    flightRunways: [{ end: "departure", runwayId: byDesignator("25C") }],
    closures: closed(closure("07C", "NOTAM A2841/26"), closure("25C", "NOTAM A2841/26")),
  },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot departs from 25C and ATIS K uses it, but a NOTAM closes it. Closed wins: the runway is red with maroon ovals, without the flight's orange outline. A click anywhere on the red outlines the runway and opens the popup, which names both.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(runwayEnd(canvasElement, "25C")).toHaveClass("map-runway-end--closed"));
    await expect(canvasElement.querySelectorAll("path.rw-surface--closed")).toHaveLength(1);
    await expect(canvasElement.querySelectorAll("path.rw-status--flight")).toHaveLength(0);
    await expect(canvasElement.querySelectorAll("path.chart-closed-outline")).toHaveLength(0);
    canvasElement
      .querySelector(".airport-runways-layer path.chart-closed-hit")
      ?.dispatchEvent(new MouseEvent("click", { bubbles: true, ...middleOf(runwayEnd(canvasElement, "25C")) }));
    const popup = await within(canvasElement).findByRole("region", { name: "Runway 25C" });
    await expect(popup).toHaveTextContent("ClosedNOTAM A2841/26");
    await expect(popup).toHaveTextContent("In use for departures");
    await expect(canvasElement.querySelectorAll("path.chart-closed-outline")).toHaveLength(1);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(canvasElement.querySelectorAll("path.chart-closed-outline")).toHaveLength(0));
  },
};

export const ClosedRunwayHidden: Story = {
  args: { closures: closed(closure("07C", "NOTAM A2841/26"), closure("25C", "NOTAM A2841/26")) },
  parameters: {
    docs: {
      description: {
        story:
          "ATIS K uses 25C while a NOTAM closes it. With the NOTAM closures turned off in the Filters the red goes, and the runway stays grey: it never turns green as one in use, and no chevrons lead out from it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(runwayEnd(canvasElement, "25C")).toHaveClass("map-runway-end--closed"));
    const traffic = () => canvasElement.querySelector("path.chart-traffic")?.getAttribute("d");
    const leadingToOpenRunways = traffic();
    await expect(leadingToOpenRunways).toBeTruthy();
    await turnOffOnMap(canvasElement, ["NOTAM closures"]);
    await waitFor(() => expect(runwayEnd(canvasElement, "25C")).toHaveClass("map-runway-end--idle"));
    await expect(traffic()).toBe(leadingToOpenRunways);
    await expect(runwayEnd(canvasElement, "18")).toHaveClass("map-runway-end--in-use");
  },
};

export const NoAtis: Story = {
  args: {
    runwaysInUse: { arrival: [], departure: [] },
    closures: NOTHING_CLOSED,
    hasAtis: false,
  },
  parameters: {
    docs: {
      description: {
        story:
          "Without an ATIS nothing says which runways are in use, so every end oval is grey and no runway is outlined.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(runwayEnd(canvasElement, "25C")).toHaveClass("map-runway-end--unknown"));
    const ends = [...canvasElement.querySelectorAll(".map-runway-end")];
    await expect(ends.every((end) => end.classList.contains("map-runway-end--unknown"))).toBe(true);
    await expect(canvasElement.querySelectorAll("path.rw-status")).toHaveLength(0);
    await expect(canvasElement.querySelector(".chart-traffic")).toBeNull();
  },
};

export const Traffic: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Green chevrons lead in to 25L, in use for landing, and out from 25C and 18, in use for takeoff. Turning the runways off in the Filters takes them away.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector("path.chart-traffic")).not.toBeNull());
    await turnOffOnMap(canvasElement, ["Runways"]);
    await waitFor(() => expect(canvasElement.querySelector("path.chart-traffic")).toBeNull());
  },
};

export const Turned: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Two fingers turn the map, and so does dragging sideways with Ctrl held. Names stay level and the wind's arrow turns with the runways. A compass then stands above the Filters, and pressing it turns north up again.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(runwayEnd(canvasElement, "25L")).not.toBeNull());
    const map = canvasElement.querySelector<HTMLElement>(".leaflet-container") as HTMLElement;
    await expect(canvas.queryByRole("button", { name: "Turn north up" })).toBeNull();
    const arrow = canvas.getByText("Wind from 240 degrees at 8 knots").parentElement?.firstElementChild as HTMLElement;
    await expect(arrow.style.transform).toBe("rotate(420deg)");
    map.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, ctrlKey: true, clientX: 200 }));
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: 280 }));
    window.dispatchEvent(new MouseEvent("mouseup"));
    const compass = await canvas.findByRole("button", { name: "Turn north up" });
    await expect(map.style.transform).toBe("rotate(40deg)");
    await expect(arrow.style.transform).toBe("rotate(460deg)");
    await expect(runwayEnd(canvasElement, "25L")).not.toBeNull();
    await userEvent.click(compass);
    await waitFor(() => expect(canvas.queryByRole("button", { name: "Turn north up" })).toBeNull());
    await expect(map.style.transform).toBe("");
  },
};

export const RunwayEnds: Story = {
  parameters: {
    docs: {
      description: {
        story: "Arrivals on 25L, departures on 25C and 18, and 07L/25R closed by the ATIS; every end shows its course.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(runwayEnd(canvasElement, "25C")).toHaveClass("map-runway-end--in-use"));
    await expect(runwayEnd(canvasElement, "18")).toHaveClass("map-runway-end--in-use");
    await expect(runwayEnd(canvasElement, "25R")).toHaveClass("map-runway-end--closed");
    await expect(runwayEnd(canvasElement, "07L")).toHaveTextContent(/^07L\d{3}°$/);
    await expect(runwayEnd(canvasElement, "07C")).toHaveClass("map-runway-end--idle");
    await expect(runwayEnd(canvasElement, "07C")).toHaveTextContent(/^07C\d{3}°$/);
    await expect(runwayEnd(canvasElement, "07C")?.getAttribute("style")).toMatch(/rotate\(6\d\.\ddeg\)/);
    await expect(runwayEnd(canvasElement, "25C")?.getAttribute("style")).toMatch(/rotate\(24\d\.\ddeg\)/);
    await waitFor(() => expect(canvasElement.querySelectorAll("path.rw-surface--closed")).toHaveLength(1));
    await expect(canvasElement.querySelectorAll("path.rw-status--in-use")).toHaveLength(3);
  },
};

export const ZoomedToStands: Story = {
  play: async ({ canvasElement }) => {
    await zoomToStands(canvasElement);
  },
};

export const ZoomedOnRunway: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Zoomed in on 07C/25C, whose ends are both out of view: each end oval rides on the runway at the map's edge, the length sits on the visible part clear of the other runways and labels, larger the closer the map is, and the 306 m displaced threshold of 25C is drawn yellow.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const map = canvasElement.querySelector<HTMLElement>(".leaflet-container") as HTMLElement;
    await waitFor(() => expect(runwayEnd(canvasElement, "25C")).not.toBeNull());
    for (let step = 0; step < 3; step += 1) {
      await zoomOnce(canvasElement, () => doubleClickAt(map, runwayMiddle(canvasElement, "07C", "25C")));
    }
    await expect(canvasElement.querySelector(".leaflet-image-layer path.rw-chevron")).not.toBeNull();
    await expect(canvasElement.querySelector(".leaflet-image-layer path.rw-marking")).not.toBeNull();
    const frame = map.getBoundingClientRect();
    for (const designator of ["07C", "25C"]) {
      await waitFor(() => {
        const box = runwayEnd(canvasElement, designator)?.getBoundingClientRect();
        expect(box?.left).toBeGreaterThanOrEqual(frame.left);
        expect(box?.right).toBeLessThanOrEqual(frame.right);
        expect(box?.top).toBeGreaterThanOrEqual(frame.top);
        expect(box?.bottom).toBeLessThanOrEqual(frame.bottom);
      });
    }
    const label = await waitFor(() => {
      const found = [...canvasElement.querySelectorAll<HTMLElement>(".map-runway-length")].find((length) =>
        length.textContent?.startsWith("4000m"),
      );
      expect(found).toBeDefined();
      return found as HTMLElement;
    });
    const before = Number.parseFloat(label.style.fontSize);
    await zoomOnce(canvasElement, () => doubleClickAt(map, runwayMiddle(canvasElement, "07C", "25C")));
    await waitFor(() => {
      const sizes = [...canvasElement.querySelectorAll<HTMLElement>(".map-runway-length")].map((length) =>
        Number.parseFloat(length.style.fontSize),
      );
      expect(Math.max(...sizes)).toBeGreaterThan(before);
    });
  },
};

export const StandPopup: Story = {
  args: {
    renderStandActions: (parkingPosition) => (
      <button type="button" className="text-sm underline">
        Set {parkingPosition.name} as departure stand
      </button>
    ),
  },
  parameters: {
    docs: {
      description: { story: "A stand clicked at stand level opens its popup, with the page's actions under it." },
    },
  },
  play: async ({ canvasElement }) => {
    await zoomToTerminal(canvasElement);
    const marker = await waitFor(() => {
      const found = canvasElement.querySelector<HTMLElement>(".chart-stand-name");
      expect(found).not.toBeNull();
      return found as HTMLElement;
    });
    const name = marker.textContent ?? "";
    marker.click();
    const popup = await within(canvasElement).findByRole("region", { name: `Stand ${name}` });
    await waitFor(() => expect(within(popup).getByRole("button", { name: /as departure stand$/ })).toBeVisible());
    await userEvent.click(within(popup).getByRole("button", { name: "Close stand details" }));
    await waitFor(() => expect(within(canvasElement).queryByRole("region", { name: `Stand ${name}` })).toBeNull());
  },
};

export const RunwayPopup: Story = {
  args: {
    renderRunwayActions: (runway) => (
      <button type="button" className="text-sm underline">
        Set {runway.designator} as departure runway
      </button>
    ),
  },
  parameters: {
    docs: {
      description: { story: "A runway end oval clicked opens the runway's popup, with the page's actions under it." },
    },
  },
  play: async ({ canvasElement }) => {
    const oval = await waitFor(() => {
      const found = canvasElement.querySelector<HTMLElement>('.leaflet-marker-icon[title="Runway 25C"]');
      expect(found).not.toBeNull();
      return found as HTMLElement;
    });
    oval.click();
    const popup = await within(canvasElement).findByRole("region", { name: "Runway 25C" });
    await waitFor(() => expect(popup).toBeVisible());
    await expect(within(popup).getByRole("button", { name: "Set 25C as departure runway" })).toBeVisible();
    await userEvent.click(within(popup).getByRole("button", { name: "Close runway details" }));
    await waitFor(() => expect(within(canvasElement).queryByRole("region", { name: "Runway 25C" })).toBeNull());
  },
};

export const LayerHidden: Story = {
  play: async ({ canvasElement }) => {
    await turnOffOnMap(canvasElement, ["Runways"]);
    await waitFor(() => expect(runwayEnd(canvasElement, "25L")).toBeNull());
  },
};
