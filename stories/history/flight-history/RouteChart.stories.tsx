import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import type { MapProjection } from "~/features/flight/hooks/useMapProjection";
import { RouteChart } from "~/features/route/components/Chart/RouteChart";
import { routeLineColor } from "~/features/route/model/mapper/chartColors.mapper";
import { flightFixture } from "../../fixtures/flights";
import {
  polarBriefing,
  polarEtopsAirports,
  polarEtopsBriefing,
  routeBriefingState,
  transpolarBriefing,
} from "../../fixtures/routes";

const RENDERER_KEY = "map-projection.route-chart";

function withRenderer(renderer: MapProjection) {
  return () => {
    window.localStorage.setItem(RENDERER_KEY, JSON.stringify(renderer));

    return () => window.localStorage.removeItem(RENDERER_KEY);
  };
}

function drawnRuns(canvasElement: HTMLElement): number[][][] {
  const paths = canvasElement.querySelectorAll(`path[stroke="${routeLineColor("light")}"]`);

  return [...paths].flatMap((path) =>
    (path.getAttribute("d") ?? "")
      .split("M")
      .filter(Boolean)
      .map((run) => run.split("L").map((vertex) => vertex.trim().split(" ").map(Number))),
  );
}

const meta = {
  title: "History/Flight history/Route chart",
  component: RouteChart,
  decorators: [
    (Story) => (
      <div className="h-[32rem] w-full">
        <Story />
      </div>
    ),
  ],
  args: {
    flight: flightFixture({ route: "polar", status: FlightStatus.InCruise }),
    briefing: polarBriefing,
    state: routeBriefingState(polarBriefing),
  },
  argTypes: {
    flight: { control: false, description: "Its airports are labelled and included in the fit." },
    briefing: { control: false, description: "The planned route and any oceanic track." },
    state: { control: false, description: "Briefing state shared with the route table." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The planned route on the Route tab of a closed flight's Documents, and on the Operations flight's Route page.

- **Route:** every leg between two fixes is a great circle, so it curves on the map instead of running straight.
- **Names:** the airports at both ends are dots with their ICAO codes. A waypoint is dotted and named once its name has
  room on the map, so zooming in names more of them; pointing at the line where one lies names it at any zoom.
- **Oceanic track:** the dotted line is drawn the same way.
- **Antimeridian:** a route that crosses it stays one continuous line, and the view centres on the route.
- **Projection:** the top bar switches between the Mercator Leaflet map and a MapLibre globe. The choice is remembered
  in \`localStorage\` under \`map-projection.route-chart\`; the globe is the default.

The basemap is VersaTiles Positrino in both projections, so the map needs a network connection.
`,
      },
    },
  },
} satisfies Meta<typeof RouteChart>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PolarRoute: Story = {
  beforeEach: withRenderer("mercator"),
  parameters: {
    docs: {
      description: {
        story:
          "New York to Hong Kong over the Arctic, with long legs between fixes, crossing the antimeridian at 80°N.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(async () => {
      const runs = drawnRuns(canvasElement);
      const longestRun = Math.max(...runs.map((run) => run.length));
      const widestStep = Math.max(
        ...runs.flatMap((run) => run.slice(1).map(([x], index) => Math.abs(x - run[index][0]))),
      );

      await expect(longestRun).toBeGreaterThan(polarBriefing.route.fixes.length);
      await expect(widestStep).toBeLessThan(canvasElement.clientWidth / 2);
    });
  },
};

export const GlobePolarRoute: Story = {
  beforeEach: withRenderer("globe"),
  parameters: {
    docs: {
      description: {
        story:
          "The same New York to Hong Kong flight on the globe. The camera centres on the route and zooms until every fix is in front of the horizon.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(
      async () => {
        await expect(canvasElement.querySelector(".maplibregl-canvas")).not.toBeNull();
        const visibleLabels = [...canvasElement.querySelectorAll<HTMLElement>(".map-airport-dot")].filter(
          (label) => label.closest<HTMLElement>(".maplibregl-marker")?.style.display !== "none",
        );
        await expect(visibleLabels).toHaveLength(2);
      },
      { timeout: 10_000 },
    );
  },
};

export const GlobeEtops: Story = {
  beforeEach: withRenderer("globe"),
  args: {
    briefing: polarEtopsBriefing,
    state: routeBriefingState(polarEtopsBriefing, polarEtopsAirports),
  },
  parameters: {
    docs: {
      description: {
        story:
          "An ETOPS 180 plan over the Arctic. The sea within 60 minutes of each adequate airport is lighter; those circles are geodesic, so they stay round on the globe instead of stretching towards the pole. The 180-minute limit is drawn only where the route crosses it, each stretch named with its airport. A name that has no room yet waits until the map is closer. Entry, equal-time, critical and exit points are diamonds in the same blue: (ETP IN), (ETP), (CP), (ETP OUT).",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(
      async () => {
        const names = [...canvasElement.querySelectorAll(".map-fix-label")].map((label) => label.textContent);
        await expect(names).toHaveLength(
          polarEtopsBriefing.route.fixes.length - 2 + (polarEtopsBriefing.etops?.points.length ?? 0),
        );
        await expect(names).toEqual(
          expect.arrayContaining(["(TOC)", "(TOD)", "(ETP IN)", "(ETP)", "(CP)", "(ETP OUT)"]),
        );
        const rings = [...canvasElement.querySelectorAll(".map-ring-label")].map((label) => label.textContent);
        await expect(rings).toEqual(expect.arrayContaining(["60 min", "CYRB 180 min", "PABR 180 min"]));
      },
      { timeout: 10_000 },
    );
  },
};

export const GlobeThroughThePole: Story = {
  beforeEach: withRenderer("globe"),
  args: {
    briefing: transpolarBriefing,
    state: routeBriefingState(transpolarBriefing),
  },
  parameters: {
    docs: {
      description: {
        story:
          "New York to Hong Kong straight over the North Pole, through fixes at 88° and 89°N. The Mercator tiles under the globe stop at 85°N, so the globe draws the part of the route north of that, and the fixes there, in its own projected layer.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(
      async () => {
        const layer = (id: string) => canvasElement.querySelectorAll(`.maplibregl-canvas + svg [data-layer="${id}"]`);
        await expect(layer("briefing-route").length).toBeGreaterThan(0);
        await expect(layer("briefing-fixes")).toHaveLength(3);
        await expect(layer("briefing-fix-targets")).toHaveLength(3);
      },
      { timeout: 10_000 },
    );
  },
};
