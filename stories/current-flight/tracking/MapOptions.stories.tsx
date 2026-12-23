import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useEffect, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { type MapSettings, MapSettingsProvider, useMapSettings } from "~/app-state/useMapSettings";
import { FlightStatus } from "~/features/flight";
import { MapOptionsControl } from "~/features/flight/components/Map/Box/Overlay/MapOptionsControl";
import type { MapProjection } from "~/features/flight/hooks/useMapProjection";
import type { MapType } from "~/features/flight/hooks/useMapType";
import { trackingMapIntent } from "~/features/flight/model/calculation/trackingView.calculation";
import { translateOceanicDirection } from "~/features/route/i18n";
import { OceanicDirection } from "~/features/route/model/route.model";
import { openedDialog } from "../../support/modal";

const MAP_SETTINGS = "map-settings";

type MapOptionsArgs = {
  status: FlightStatus;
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

function MapOptions({
  status,
  hasFiledRoute,
  hasEtopsRings,
  onProjectionChange,
  onMapTypeChange,
  onSettingsChange,
}: MapOptionsArgs) {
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
    <MapSettingsProvider intent={trackingMapIntent(status)}>
      <SettingsReport onChange={onSettingsChange} />
      <div className="flex h-[36rem] items-end rounded-2xl border border-gray-200 bg-sky-100 p-3 dark:border-gray-800 dark:bg-slate-800">
        <MapOptionsControl
          size="sm"
          triggerClassName="relative"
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
  return within(canvasElement).getByRole("button", { name: "Map options" });
}

async function opened(canvasElement: HTMLElement) {
  await userEvent.click(trigger(canvasElement));

  const panel = await openedDialog(canvasElement, "Map options");
  const body = within(canvasElement.ownerDocument.body);
  await waitFor(() => expect(body.getByRole("dialog", { name: "Map options" })).toBeVisible());

  return panel;
}

async function panelGone(canvasElement: HTMLElement) {
  const body = within(canvasElement.ownerDocument.body);

  await waitFor(() => expect(body.queryByRole("dialog", { hidden: true })).toBeNull());
  await expect(trigger(canvasElement)).toHaveAttribute("aria-expanded", "false");
}

const reports = (settings: Partial<MapSettings>) => expect.objectContaining(settings);

const OPTION_CHOICES: [string, Partial<MapSettings>][] = [
  ["Great circle: Dim", { greatCircleDisplay: "dim" }],
  ["Flight route: No", { routeDisplay: "hide" }],
  ["ETP rings: Dim", { etopsDisplay: "dim" }],
];

const meta = {
  title: "Current flight/Tracking/Map options",
  component: MapOptions,
  args: {
    status: FlightStatus.InCruise,
    hasFiledRoute: true,
    hasEtopsRings: true,
    onProjectionChange: fn(),
    onMapTypeChange: fn(),
    onSettingsChange: fn(),
  },
  argTypes: {
    status: { control: "select", options: Object.values(FlightStatus) },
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
      story: { inline: false, iframeHeight: 640 },
      description: {
        component:
          "The Map options button at the foot of the Tracking map opens a floating panel that grows from it. Projection switches the map between Mercator and the globe. Type switches between Basic, which marks the airports by name, and Professional, which draws MyPreflight Map at the airport in view; it is drawn on Mercator only, so choosing Professional leaves the globe and choosing Globe goes back to Basic. In Auto mode the map follows the flight phase (the departure stand, taxi out, cruise, taxi in, the arrival stand) and the panel says which; Manual hands over what the map follows, how strongly it draws the great circle, the filed route and the ETP rings, and the FIR and oceanic track overlays. The settings are kept on the device. Escape, a click outside it, the button again or tabbing past its last control closes it, and Escape and tabbing out hand focus back to the button.",
      },
    },
  },
} satisfies Meta<typeof MapOptions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FollowsTheFlightPhase: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "In cruise, on Auto: the panel offers the projection and the mode, and says the map follows the whole route for the cruise. Choosing Globe switches the projection; Escape closes the panel and focus goes back to the button.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    await expect(trigger(canvasElement)).toHaveAttribute("aria-expanded", "false");

    const panel = await opened(canvasElement);

    await expect(trigger(canvasElement)).toHaveAttribute("aria-expanded", "true");
    await expect(panel.getByRole("button", { name: "Map projection: Mercator" })).toHaveFocus();
    await expect(panel.getByRole("button", { name: "Map mode: Auto" })).toHaveAttribute("aria-pressed", "true");
    await expect(panel.getByText("Follows the flight phase: Cruise")).toBeVisible();
    await expect(panel.queryByRole("group", { name: "Follow" })).toBeNull();
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(
      reports({ mode: "auto", centerOn: "route", autoCenter: true }),
    );

    await userEvent.click(panel.getByRole("button", { name: "Map projection: Globe" }));

    await expect(args.onProjectionChange).toHaveBeenCalledOnce();
    await expect(args.onProjectionChange).toHaveBeenCalledWith("globe");
    await expect(panel.getByRole("button", { name: "Map projection: Globe" })).toHaveAttribute("aria-pressed", "true");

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
          "Switching to Manual opens every option. Each choice is saved as it is made: what the map follows, how it draws the great circle, the filed route and the ETP rings, and the FIR and oceanic track overlays, which add the FIR source and the westbound and eastbound track key. Pressing the button again closes the panel.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const panel = await opened(canvasElement);

    await userEvent.click(panel.getByRole("button", { name: "Map mode: Manual" }));

    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports({ mode: "manual" }));
    await expect(panel.queryByText(/^Follows the flight phase/)).toBeNull();
    await expect(panel.getByRole("button", { name: "Follow: Route" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(panel.getByRole("button", { name: "Follow: Aircraft" }));
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports({ centerOn: "aircraft", autoCenter: true }));

    for (const [follow, centerOn] of [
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

    for (const [option, setting] of OPTION_CHOICES) {
      await userEvent.click(panel.getByRole("radio", { name: option }));
      await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports(setting));
      await expect(panel.getByRole("radio", { name: option })).toBeChecked();
    }

    await expect(panel.queryByText(/^FIRs from/)).toBeNull();
    await userEvent.click(panel.getByRole("radio", { name: "FIRs: Yes" }));
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports({ firDisplay: "show" }));
    await expect(panel.getByRole("link", { name: "VATSpy Data Project" })).toBeVisible();

    await expect(panel.queryByText(translateOceanicDirection(OceanicDirection.West))).toBeNull();
    await userEvent.click(panel.getByRole("radio", { name: "NATs: Yes" }));
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(
      reports({ natDisplay: "show", pacotsDisplay: "hide" }),
    );
    await expect(panel.getByText(translateOceanicDirection(OceanicDirection.West))).toBeVisible();
    await expect(panel.getByText(translateOceanicDirection(OceanicDirection.East))).toBeVisible();

    await userEvent.click(panel.getByRole("radio", { name: "PACOTS: Dim" }));
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(reports({ natDisplay: "show", pacotsDisplay: "dim" }));
    await expect(JSON.parse(window.localStorage.getItem(MAP_SETTINGS) ?? "{}")).toEqual(
      expect.objectContaining({ mode: "manual", greatCircleDisplay: "dim", natDisplay: "show" }),
    );

    await userEvent.click(trigger(canvasElement));

    await panelGone(canvasElement);
  },
};

export const BackToTheFlightPhase: Story = {
  args: { status: FlightStatus.BoardingStarted },
  beforeEach: () => {
    window.localStorage.setItem(MAP_SETTINGS, JSON.stringify({ mode: "manual" }));
  },
  parameters: {
    docs: {
      description: {
        story:
          "During boarding, after the pilot took the map over: the panel opens on Manual, and following the destination is kept as a manual choice. Going back to Auto hands the map to the flight phase, which holds the departure stand. A click outside closes the panel.",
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

    await expect(panel.getByText("Follows the flight phase: Departure stand")).toBeVisible();
    await expect(args.onSettingsChange).toHaveBeenLastCalledWith(
      reports({ mode: "auto", centerOn: "departure", autoCenter: true }),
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

    const route = panel.getByRole("radiogroup", { name: "Flight route" });
    const rings = panel.getByRole("radiogroup", { name: "ETP rings" });

    await expect(route).toHaveAttribute("aria-disabled", "true");
    await expect(route).toHaveAttribute("title", "This flight has no filed route waypoints");
    await expect(rings).toHaveAttribute("title", "This flight has no ETOPS plan");
    for (const radio of [...within(route).getAllByRole("radio"), ...within(rings).getAllByRole("radio")]) {
      await expect(radio).toBeDisabled();
    }
    await expect(panel.getByRole("radio", { name: "Great circle: No" })).toBeEnabled();

    panel.getByRole("button", { name: "Map type: Professional" }).focus();
    await userEvent.tab();

    await panelGone(canvasElement);
    await expect(trigger(canvasElement)).toHaveFocus();
  },
};
