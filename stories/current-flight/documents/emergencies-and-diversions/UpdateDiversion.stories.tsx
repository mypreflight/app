import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { UpdateDiversionModal } from "~/features/diversion/components/UpdateDiversionModal";
import { type Diversion, DiversionReason, DiversionSeverity } from "~/features/diversion/model/diversion.model";
import type { UpdateDiversionRequest } from "~/features/diversion/request";
import { type Flight, FlightStatus } from "~/features/flight";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { formatDate } from "~/shared/lib/time";
import { allAirports, newark, newYork, weatherDiversion, wholeMinutesFromNow } from "../../../fixtures/abnormal";
import { airportMarker, outlinesOf } from "../../../fixtures/airports";
import { flightFixture, recordedTrack, trackedFlight } from "../../../fixtures/flights";
import { withApi } from "../../../support/api";
import { openedDialog } from "../../../support/modal";

type UpdateArgs = {
  flight: Flight;
  diversion: Diversion;
  updateDiversion: (body: UpdateDiversionRequest) => Promise<void>;
  close: () => void;
};

const outlineOf = outlinesOf(allAirports);
const airportsServed = fn(async () => allAirports.map(airportMarker));
const airportsWithoutTrack = fn(async () => allAirports.map(airportMarker));
const airportsForValidation = fn(async () => allAirports.map(airportMarker));
const airportsAfterLanding = fn(async () => allAirports.map(airportMarker));
const airportsWhileCancelling = fn(async () => allAirports.map(airportMarker));

const lastPosition = recordedTrack[recordedTrack.length - 1];

const eta = "Estimated time at diversion airport (Zulu)";

const afterLanding = {
  statusCode: 400,
  message: "Diversion can be reported to flights in Taxiing Out or In Cruise status only",
};

const reportedAsIs = {
  severity: weatherDiversion.severity,
  reason: weatherDiversion.reason,
  freeText: weatherDiversion.freeText,
  airportId: newYork.id,
  notifySecurityOnGround: false,
  notifyMedicalOnGround: false,
  notifyFirefightersOnGround: false,
  estimatedTimeAtDestination: weatherDiversion.estimatedTimeAtDestination.toISOString(),
};

const meta = {
  title: "Current flight/Documents/Emergencies and diversions/Update diversion",
  render: ({ flight, diversion, updateDiversion, close }) => (
    <TrackedFlightContext.Provider value={{ ...trackedFlight(flight), diversion, updateDiversion }}>
      <UpdateDiversionModal diversion={diversion} close={close} />
    </TrackedFlightContext.Provider>
  ),
  decorators: [withApi({ airportService: { fetchMarkers: airportsServed, fetchOutline: outlineOf } })],
  args: {
    flight: flightFixture({ status: FlightStatus.InCruise }),
    diversion: weatherDiversion,
    updateDiversion: fn(async () => {}),
    close: fn(),
  },
  argTypes: {
    flight: { control: false },
    diversion: { control: false },
    updateDiversion: { control: false },
    close: { control: false },
  },
  parameters: {
    adsbTrack: recordedTrack,
    docs: {
      description: {
        component: `
Opens from Edit on the active diversion in the flight's Emergencies and diversions document, for the pilot. Edit
stays on after landing, but the API takes the change only from off-block until landing.

It holds the diversion as reported, with the same fields as Report diversion, and saves the whole of it again. The
position moves to the aircraft's latest ADS-B position, or stays where the decision was made when there is none.
`,
      },
    },
  },
} satisfies Meta<UpdateArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ChangingTheAirport: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "AA4912 is diverting to JFK. ATC can't take it there, so the pilot picks Newark instead, with a new arrival time, and saves at the aircraft's latest position.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const arrival = wholeMinutesFromNow(18);
    const dialog = await openedDialog(canvasElement, "Update diversion");
    const airport = dialog.getByRole("button", { name: /^Diversion airport/ });
    await waitFor(() => expect(airport).toHaveTextContent("New York JFKIATA: JFK, ICAO: KJFK"));
    await expect(dialog.getByRole("combobox", { name: /^Severity/ })).toHaveValue(DiversionSeverity.Caution);
    await expect(dialog.getByRole("textbox", { name: eta })).toHaveValue(
      formatDate(weatherDiversion.estimatedTimeAtDestination),
    );
    await expect(dialog.getByRole("textbox", { name: /^Description/ })).toHaveValue(weatherDiversion.freeText);

    await userEvent.click(airport);
    await userEvent.type(dialog.getByRole("combobox", { name: /^Diversion airport/ }), "Newark");
    const airports = within(await within(document.body).findByRole("listbox", { name: /^Diversion airport/ }));
    await userEvent.click(airports.getByRole("option", { name: /^Newark Liberty Intl/ }));
    await expect(dialog.getByRole("button", { name: /^Diversion airport/ })).toHaveTextContent(
      "Newark Liberty IntlIATA: EWR, ICAO: KEWR",
    );

    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Reason/ }), DiversionReason.AirTrafficControl);
    await userEvent.clear(dialog.getByRole("textbox", { name: eta }));
    await userEvent.type(dialog.getByRole("textbox", { name: eta }), formatDate(arrival));
    await userEvent.tab();
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() =>
      expect(args.updateDiversion).toHaveBeenCalledWith({
        ...reportedAsIs,
        reason: DiversionReason.AirTrafficControl,
        airportId: newark.id,
        position: { latitude: lastPosition.latitude, longitude: lastPosition.longitude },
        estimatedTimeAtDestination: arrival.toISOString(),
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const WithoutLivePosition: Story = {
  decorators: [withApi({ airportService: { fetchMarkers: airportsWithoutTrack, fetchOutline: outlineOf } })],
  parameters: {
    adsbTrack: [],
    docs: {
      description: {
        story:
          "ADS-B has no position for the flight. The pilot asks firefighters to meet the aircraft and saves with ⌘↵ (Ctrl↵ off Apple devices) from the description, and the diversion keeps the position it was reported at.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update diversion");
    await waitFor(() => expect(airportsWithoutTrack).toHaveBeenCalled());
    await userEvent.click(dialog.getByRole("checkbox", { name: "Firefighters" }));
    await userEvent.click(dialog.getByRole("textbox", { name: /^Description/ }));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() =>
      expect(args.updateDiversion).toHaveBeenCalledWith({
        ...reportedAsIs,
        position: weatherDiversion.position,
        notifyFirefightersOnGround: true,
      }),
    );
  },
};

export const MissingDetails: Story = {
  decorators: [withApi({ airportService: { fetchMarkers: airportsForValidation, fetchOutline: outlineOf } })],
  parameters: {
    docs: {
      description: {
        story:
          "The pilot cleared the arrival time and the description, so the form asks for both and sends nothing. The airport can be changed but not cleared.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update diversion");
    await expect(dialog.queryByRole("button", { name: "Clear selection" })).toBeNull();

    await userEvent.clear(dialog.getByRole("textbox", { name: eta }));
    await userEvent.tab();
    await userEvent.clear(dialog.getByRole("textbox", { name: /^Description/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Estimated time at destination is required")).toBeVisible());
    await expect(dialog.getByText("Description is required")).toBeVisible();
    await expect(args.updateDiversion).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const AfterLanding: Story = {
  decorators: [withApi({ airportService: { fetchMarkers: airportsAfterLanding, fetchOutline: outlineOf } })],
  args: {
    flight: flightFixture({ status: FlightStatus.TaxiingIn }),
    updateDiversion: fn(async () => {
      throw afterLanding;
    }),
  },
  parameters: {
    docs: {
      description: {
        story:
          "The aircraft has landed and Edit still opens the dialog, but the API refuses the change. The dialog stays open with it, and the message goes to a toast.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update diversion");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Severity/ }), DiversionSeverity.Advisory);
    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() =>
      expect(args.updateDiversion).toHaveBeenCalledWith(
        expect.objectContaining({ severity: DiversionSeverity.Advisory }),
      ),
    );
    await expect(dialog.getByRole("combobox", { name: /^Severity/ })).toHaveValue(DiversionSeverity.Advisory);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const KeepingItAsIs: Story = {
  decorators: [withApi({ airportService: { fetchMarkers: airportsWhileCancelling, fetchOutline: outlineOf } })],
  parameters: {
    docs: {
      description: { story: "The pilot changed their mind: Cancel and Escape both close it without saving." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update diversion");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.updateDiversion).not.toHaveBeenCalled();
  },
};
