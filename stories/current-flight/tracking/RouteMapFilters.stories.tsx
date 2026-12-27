import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useEffect, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { type MapIntent, type MapSettings, MapSettingsProvider, useMapSettings } from "~/app-state/useMapSettings";
import { RouteMapFilters } from "~/features/flight/components/Map/Box/Overlay/RouteMapFilters";
import type { MapProjection } from "~/features/flight/hooks/useMapProjection";
import type { MapType } from "~/features/flight/hooks/useMapType";
import { CROSSING, FLOWN_SO_FAR } from "~/features/flight/model/trackingView.model";
import { translateOceanicDirection } from "~/features/route/i18n";
import { OceanicDirection } from "~/features/route/model/route.model";
import { openedDialog } from "../../support/modal";

const MAP_SETTINGS = "map-settings";

type FiltersArgs = {
  intent: MapIntent;
  hasFiledRoute: boolean;
  hasEtopsRings: boolean;
  onProjectionChange: (projection: MapProjection) => void;
  onMapTypeChange: (type: MapType) => void;
  onSettingsChange: (settings: MapSettings) => void;
};

type SettingsReportProps = {
  onChange: (settings: MapSettings) => void;
};

function SettingsReport({ onChange }: SettingsReportProps) {
  const reported = JSON.stringify(useMapSettings().mapSettings);

  useEffect(() => {
    onChange(JSON.parse(reported));
  }, [reported, onChange]);

  return null;
}

function Filters({
  intent,
  hasFiledRoute,
  hasEtopsRings,
  onProjectionChange,
  onMapTypeChange,
  onSettingsChange,
}: FiltersArgs) {
  const [projection, setProjection] = useState<MapProjection>("mercator");
  const [mapType, setMapType] = useState<MapType>("basic");

  const changeProjection = (next: MapProjection) => {
    setProjection(next);
    onProjectionChange(next);
  };

  const changeMapType = (next: MapType) => {
    setMapType(next);
    onMapTypeChange(next);
  };

  return (
    <MapSettingsProvider intent={intent}>
      <SettingsReport onChange={onSettingsChange} />
      <div className="flex h-[44rem] items-end justify-end rounded-2xl border border-gray-200 bg-sky-100 p-3 dark:border-gray-800 dark:bg-slate-800">
        <RouteMapFilters
          className="relative"
          projection={projection}
          onProjectionChange={changeProjection}
          mapType={mapType}
          onMapTypeChange={changeMapType}
          hasFiledRoute={hasFiledRoute}
          hasEtopsRings={hasEtopsRings}
        />
      </div>
    </MapSettingsProvider>
  );
}

function trigger(canvasElement: HTMLElement): HTMLElement {
  return within(canvasElement).getByRole("button", { name: "Filters" });
}

async function opened(canvasElement: HTMLElement) {
  await userEvent.click(trigger(canvasElement));

  const panel = await openedDialog(canvasElement, "Filters");
  const body = within(canvasElement.ownerDocument.body);
  await waitFor(() => expect(body.getByRole("dialog", { name: "Filters" })).toBeVisible());

  return panel;
}

async function panelGone(canvasElement: HTMLElement) {
  const body = within(canvasElement.ownerDocument.body);

  await waitFor(() => expect(body.queryByRole("dialog", { hidden: true })).toBeNull());
  await expect(trigger(canvasElement)).toHaveAttribute("aria-expanded", "false");
}

const reports = (settings: Partial<MapSettings>) => expect.objectContaining(settings);

const FLIGHT_DATA: [string, keyof MapSettings][] = [
  ["Great circle", "greatCircleDisplay"],
  ["Flight route", "routeDisplay"],
  ["ETP rings", "etopsDisplay"],
];

const meta = {
  title: "Current flight/Tracking/Filters",
  component: Filters,
  args: {
    intent: FLOWN_SO_FAR,
    hasFiledRoute: true,
    hasEtopsRings: true,
    onProjectionChange: fn(),
    onMapTypeChange: fn(),
    onSettingsChange: fn(),
  },
  argTypes: {
    intent: {
      control: "select",
      options: ["In cruise", "Oceanic"],
      mapping: { "In cruise": FLOWN_SO_FAR, Oceanic: CROSSING },
    },
  },
  beforeEach: () => {
    const stored = window.localStorage.getItem(MAP_SETTINGS);
    window.localStorage.removeItem(MAP_SETTINGS);

    return () => {
      if (stored === null) {
        window.localStorage.removeItem(MAP_SETTINGS);
      } else {
        window.localStorage.setItem(MAP_SETTINGS, stored);
      }
    };
  },
  parameters: {
    docs: {
      story: { inline: false, iframeHeight: 760 },
      description: {
        component:
          "The Filters of a flight's route map, with the button, the panel and the tiles of MyPreflight Maps. The button stands in the map's bottom right corner and the panel opens beside it. A tile turns the great circle, the filed route, the ETP rings, the FIRs or the oceanic tracks on and off, and Dim on a tile that is on draws it faintly. Below them are what the map follows, Auto or Manual, Mercator or the globe, and Basic, which marks the airports with a dot, or Professional, which draws MyPreflight Map at the airport in view; Professional is drawn on Mercator only, so choosing it leaves the globe and choosing Globe goes back to Basic. In Auto the map follows the view it is on (from the departure to the aircraft in cruise, the crossing on Oceanic) and the panel says which; changing a tile or what it follows takes the map over, as Manual does. The settings are kept on the device. The map can be moved with the panel open; Escape, a click outside the map, the button again or tabbing past the last control closes it, and Escape and tabbing out hand focus back to the button.",
      },
    },
  },
} satisfies Meta<typeof Filters>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FollowsTheFlightPhase: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "In cruise, on Auto: the panel says the map keeps the departure airport and the aircraft in view. Choosing Globe switches the projection and stays on Auto; turning the ETP rings on takes the map over. Escape closes the panel and focus goes back to the button.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    await expect(trigger(canvasElement)).toHaveAttribute("aria-expanded", "false");

    const panel = await opened(canvasElement);

    await expect(trigger(canvasElement)).toHaveAttribute("aria-expanded", "true");
    await expect(panel.getByRole("checkbox", { name: "Great circle" })).toHaveFocus();
    await expect(panel.getByRole("button", { name: "Map mode: Auto" })).toHaveAttribute("aria-pressed", "true");
    await expect(panel.getByText("Follows the flight phase: Departure to aircraft")).toBeVisible();
    await expect(panel.getByRole("checkbox", { name: "ETP rings" })).not.toBeChecked();
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(
      reports({ mode: "auto", centerOn: "flown", autoCenter: true }),
    );

    await userEvent.click(panel.getByRole("button", { name: "Map projection: Globe" }));

    await expect(args.onProjectionChange).toHaveBeenCalledOnce();
    await expect(args.onProjectionChange).toHaveBeenCalledWith("globe");
    await expect(panel.getByRole("button", { name: "Map projection: Globe" })).toHaveAttribute("aria-pressed", "true");
    await expect(panel.getByRole("button", { name: "Map mode: Auto" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(panel.getByRole("checkbox", { name: "ETP rings" }));

    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(
      reports({ mode: "manual", centerOn: "flown", autoCenter: true, etopsDisplay: "show" }),
    );
    await expect(panel.getByRole("button", { name: "Map mode: Manual" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.keyboard("{Escape}");

    await panelGone(canvasElement);
    await expect(trigger(canvasElement)).toHaveFocus();
  },
};

export const Professional: Story = {
  parameters: {
    docs: {
      description: {
        story: "The map starts on Basic. Choosing Professional asks the map for the airport's ground, in either mode.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const panel = await opened(canvasElement);

    await expect(panel.getByRole("button", { name: "Map type: Basic" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(panel.getByRole("button", { name: "Map type: Professional" }));

    await expect(args.onMapTypeChange).toHaveBeenCalledWith("professional");
    await expect(panel.getByRole("button", { name: "Map type: Professional" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(panel.getByRole("button", { name: "Map mode: Manual" }));

    await expect(panel.getByRole("button", { name: "Map type: Professional" })).toBeVisible();
  },
};

export const Manual: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "On Manual each choice is saved as it is made: what the map follows, whether it draws the great circle, the filed route and the ETP rings, faintly or not, and the FIR and oceanic track overlays, which add the FIR source and the westbound and eastbound track key. Pressing the button again closes the panel.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const panel = await opened(canvasElement);

    await userEvent.click(panel.getByRole("button", { name: "Map mode: Manual" }));

    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports({ mode: "manual" }));
    await expect(panel.queryByText(/^Follows the flight phase/)).toBeNull();
    await expect(panel.getByRole("button", { name: "Follow: Flown" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(panel.getByRole("button", { name: "Follow: Aircraft" }));
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports({ centerOn: "aircraft", autoCenter: true }));

    for (const [follow, centerOn] of [
      ["Route", "route"],
      ["Flown", "flown"],
      ["Departure", "departure"],
      ["Destination", "destination"],
    ] as const) {
      await userEvent.click(panel.getByRole("button", { name: `Follow: ${follow}` }));
      await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports({ centerOn, autoCenter: true }));
    }

    await userEvent.click(panel.getByRole("button", { name: "Follow: Off" }));
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(
      reports({ centerOn: "destination", autoCenter: false }),
    );
    await expect(panel.getByRole("button", { name: "Follow: Off" })).toHaveAttribute("aria-pressed", "true");

    for (const [name, setting] of FLIGHT_DATA) {
      const tile = panel.getByRole("checkbox", { name });
      const shown = (tile as HTMLInputElement).checked;
      if (!shown) await userEvent.click(tile);
      await userEvent.click(panel.getByRole("button", { name: `Dim ${name}` }));
      await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports({ [setting]: "dim" }));
      await expect(tile).toBeChecked();
      await userEvent.click(tile);
      await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports({ [setting]: "hide" }));
      await expect(panel.queryByRole("button", { name: `Dim ${name}` })).toBeNull();
    }

    await expect(panel.queryByText(/^FIRs from/)).toBeNull();
    await userEvent.click(panel.getByRole("checkbox", { name: "FIRs" }));
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports({ firDisplay: "show" }));
    await expect(panel.getByRole("link", { name: "VATSpy Data Project" })).toBeVisible();

    await expect(panel.queryByText(translateOceanicDirection(OceanicDirection.West))).toBeNull();
    await userEvent.click(panel.getByRole("checkbox", { name: "NATs" }));
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(
      reports({ natDisplay: "show", pacotsDisplay: "hide" }),
    );
    await expect(panel.getByText(translateOceanicDirection(OceanicDirection.West))).toBeVisible();
    await expect(panel.getByText(translateOceanicDirection(OceanicDirection.East))).toBeVisible();

    await userEvent.click(panel.getByRole("checkbox", { name: "PACOTS" }));
    await userEvent.click(panel.getByRole("button", { name: "Dim PACOTS" }));
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports({ natDisplay: "show", pacotsDisplay: "dim" }));
    await expect(JSON.parse(window.localStorage.getItem(MAP_SETTINGS) ?? "{}")).toEqual(
      expect.objectContaining({ mode: "manual", greatCircleDisplay: "hide", natDisplay: "show" }),
    );

    await userEvent.click(trigger(canvasElement));

    await panelGone(canvasElement);
  },
};

export const BackToTheFlightPhase: Story = {
  args: { intent: CROSSING },
  beforeEach: () => {
    window.localStorage.setItem(MAP_SETTINGS, JSON.stringify({ mode: "manual" }));
  },
  parameters: {
    docs: {
      description: {
        story:
          "On Oceanic, after the pilot took the map over: the panel opens on Manual, and following the destination is kept as a manual choice. Going back to Auto hands the map to the view, which shows the crossing with its ETP rings and holds still. A click outside the map closes the panel.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const panel = await opened(canvasElement);

    await expect(panel.getByRole("button", { name: "Map mode: Manual" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(panel.getByRole("button", { name: "Follow: Destination" }));
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(
      reports({ mode: "manual", centerOn: "destination", autoCenter: true }),
    );

    await userEvent.click(panel.getByRole("button", { name: "Map mode: Auto" }));

    await expect(panel.getByText("Follows the flight phase: Crossing")).toBeVisible();
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(
      reports({ mode: "auto", centerOn: "route", autoCenter: false, etopsDisplay: "show" }),
    );

    await userEvent.click(canvasElement);

    await panelGone(canvasElement);
  },
};

export const WithoutAFiledRoute: Story = {
  args: { hasFiledRoute: false, hasEtopsRings: false },
  parameters: {
    docs: {
      description: {
        story:
          "A flight with no filed waypoints and no ETOPS plan: Flight route and ETP rings can't be changed and say why, while the great circle can. Tabbing past the panel's last control closes it and returns focus to the button.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const panel = await opened(canvasElement);

    await userEvent.click(panel.getByRole("button", { name: "Map mode: Manual" }));

    const route = panel.getByRole("checkbox", { name: "Flight route" });
    const rings = panel.getByRole("checkbox", { name: "ETP rings" });

    await expect(route).toBeDisabled();
    await expect(rings).toBeDisabled();
    await expect(panel.getByTitle("This flight has no filed route waypoints")).toContainElement(route);
    await expect(panel.getByTitle("This flight has no ETOPS plan")).toContainElement(rings);
    await expect(panel.getByRole("checkbox", { name: "Great circle" })).toBeEnabled();

    panel.getByRole("button", { name: "Map type: Professional" }).focus();
    await userEvent.tab();

    await panelGone(canvasElement);
    await expect(trigger(canvasElement)).toHaveFocus();
  },
};
