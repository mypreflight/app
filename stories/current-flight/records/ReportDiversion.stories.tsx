import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { ReportDiversionModal } from "~/features/diversion/components/ReportDiversionModal";
import { DiversionReason, DiversionSeverity } from "~/features/diversion/model/diversion.model";
import type { ReportDiversionRequest } from "~/features/diversion/request";
import { type Flight, FlightStatus } from "~/features/flight";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { formatDate } from "~/shared/lib/time";
import { allAirports, newark, newYork, philadelphia, wholeMinutesFromNow } from "../../fixtures/abnormal";
import { airportMarker, outlinesOf } from "../../fixtures/airports";
import { flightFixture, recordedTrack, trackedFlight } from "../../fixtures/flights";
import { withApi } from "../../support/api";
import { openedDialog } from "../../support/modal";

type ReportArgs = {
  flight: Flight;
  reportDiversion: (body: ReportDiversionRequest) => Promise<void>;
  close: () => void;
};

const outlineOf = outlinesOf(allAirports);
const airportsServed = fn(async () => allAirports.map(airportMarker));
const airportsForTheSearch = fn(async () => allAirports.map(airportMarker));
const airportsForValidation = fn(async () => allAirports.map(airportMarker));
const airportsForTheRefusal = fn(async () => allAirports.map(airportMarker));
const airportsWhileCancelling = fn(async () => allAirports.map(airportMarker));

const lastPosition = recordedTrack[recordedTrack.length - 1];

const diversionAirport = /^Diversion airport/;
const eta = "Estimated time at diversion airport (Zulu)";

const alreadyDiverted = { statusCode: 409, message: "Active diversion already exists for this flight" };

function optionTexts(list: Awaited<ReturnType<typeof airportList>>) {
  return list.getAllByRole("option").map((option) => option.textContent);
}

async function airportList() {
  return within(await within(document.body).findByRole("listbox", { name: diversionAirport }));
}

const meta = {
  title: "Current flight/Records/Report diversion",
  render: ({ flight, reportDiversion, close }) => (
    <TrackedFlightContext.Provider value={{ ...trackedFlight(flight), reportDiversion }}>
      <ReportDiversionModal close={close} />
    </TrackedFlightContext.Provider>
  ),
  decorators: [withApi({ airportService: { fetchMarkers: airportsServed, fetchOutline: outlineOf } })],
  args: {
    flight: flightFixture({ status: FlightStatus.InCruise }),
    reportDiversion: fn(async () => {}),
    close: fn(),
  },
  argTypes: {
    flight: { control: false },
    reportDiversion: { control: false },
    close: { control: false },
  },
  parameters: {
    adsbTrack: recordedTrack,
    docs: {
      description: {
        component: `
Opens from Report diversion on the flight page's bottom bar, from the Emergencies and diversions document, and from
Cancel flight once the aircraft is in the air, for the pilot, from off-block until landing while the flight has no
diversion.

- **Severity and reason.** How serious the diversion is, and why: weather by default, or an emergency, ATC, fuel,
  communications, medical, technical, security or another reason.
- **Diversion airport.** A search over every airport, keyed by code, city or name. The flight's own airports come
  first with their role on the flight: departure, destination and its alternates.
- **Estimated time.** When the aircraft reaches the diversion airport, in Zulu as \`DD-MM-YYYY HH:mm\`.
- **Notify on ground.** Whether security, medical or firefighters should meet the aircraft.

The diversion is reported at the aircraft's latest ADS-B position, or at the destination's when there is none. The
confirm is red, so it never takes ⌘↵.
`,
      },
    },
  },
} satisfies Meta<ReportArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ToTheAlternate: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Storms close Philadelphia, so AA4912 diverts to its alternate, New York JFK, with a warning and medical help on the ground. The diversion is reported where ADS-B last saw the aircraft.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const arrival = wholeMinutesFromNow(35);
    const dialog = await openedDialog(canvasElement, "Report diversion");
    await waitFor(() => expect(airportsServed).toHaveBeenCalled());

    await userEvent.click(dialog.getByRole("combobox", { name: diversionAirport }));
    await expect(optionTexts(await airportList())).toEqual(
      [
        "Boston Logan IntlDeparture · Boston, United States of America",
        "Philadelphia IntlDestination · Philadelphia, United States of America",
        "New York JFKDestination alternate · New York, United States of America",
        "Bradley IntlWindsor Locks, United States of America",
        "Newark Liberty IntlNewark, United States of America",
      ].map((row) => expect.stringContaining(row)),
    );

    await userEvent.type(dialog.getByRole("combobox", { name: diversionAirport }), "alternate");
    await userEvent.click((await airportList()).getByRole("option", { name: /^New York JFK/ }));
    await expect(dialog.getByText("New York JFK")).toBeInTheDocument();

    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Severity/ }), DiversionSeverity.Warning);
    await expect(dialog.getByRole("combobox", { name: /^Reason/ })).toHaveValue(DiversionReason.Weather);
    await userEvent.type(dialog.getByRole("textbox", { name: eta }), formatDate(arrival));
    await userEvent.tab();
    await userEvent.click(dialog.getByRole("checkbox", { name: "Medical" }));
    await userEvent.type(
      dialog.getByRole("textbox", { name: /^Description/ }),
      "Thunderstorms over PHL, diverting to the alternate.",
    );

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.reportDiversion).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Report diversion" }));

    await waitFor(() =>
      expect(args.reportDiversion).toHaveBeenCalledWith({
        severity: DiversionSeverity.Warning,
        reason: DiversionReason.Weather,
        freeText: "Thunderstorms over PHL, diverting to the alternate.",
        airportId: newYork.id,
        position: { latitude: lastPosition.latitude, longitude: lastPosition.longitude },
        notifySecurityOnGround: false,
        notifyMedicalOnGround: true,
        notifyFirefightersOnGround: false,
        estimatedTimeAtDestination: arrival.toISOString(),
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
    await expect(args.reportDiversion).toHaveBeenCalledTimes(1);
  },
};

export const SearchingEveryAirport: Story = {
  decorators: [withApi({ airportService: { fetchMarkers: airportsForTheSearch, fetchOutline: outlineOf } })],
  parameters: {
    adsbTrack: [],
    docs: {
      description: {
        story:
          "A technical problem sends the aircraft to Newark, which isn't on the plan, so the pilot finds it by its code. ADS-B has no position for the flight, so the diversion is reported at Philadelphia's.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const arrival = wholeMinutesFromNow(20);
    const dialog = await openedDialog(canvasElement, "Report diversion");
    const search = dialog.getByRole("combobox", { name: diversionAirport });

    await userEvent.type(search, "Gander");
    await expect((await airportList()).getByText("No matches found.")).toBeInTheDocument();

    await userEvent.clear(search);
    await userEvent.type(search, "PHL");
    await expect(optionTexts(await airportList())).toEqual([
      expect.stringContaining("Philadelphia IntlDestination · Philadelphia, United States of America"),
    ]);

    await userEvent.clear(search);
    await userEvent.type(search, "EWR");
    await userEvent.click((await airportList()).getByRole("option", { name: /^Newark Liberty Intl/ }));
    await expect(dialog.getByText("Newark Liberty Intl")).toBeInTheDocument();

    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Severity/ }), DiversionSeverity.Emergency);
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Reason/ }), DiversionReason.Technical);
    await userEvent.type(dialog.getByRole("textbox", { name: eta }), formatDate(arrival));
    await userEvent.tab();
    await userEvent.click(dialog.getByRole("checkbox", { name: "Firefighters" }));
    await userEvent.type(dialog.getByRole("textbox", { name: /^Description/ }), "Hydraulic system B lost.");
    await userEvent.click(dialog.getByRole("button", { name: "Report diversion" }));

    await waitFor(() =>
      expect(args.reportDiversion).toHaveBeenCalledWith({
        severity: DiversionSeverity.Emergency,
        reason: DiversionReason.Technical,
        freeText: "Hydraulic system B lost.",
        airportId: newark.id,
        position: philadelphia.location,
        notifySecurityOnGround: false,
        notifyMedicalOnGround: false,
        notifyFirefightersOnGround: true,
        estimatedTimeAtDestination: arrival.toISOString(),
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
          "The pilot reports without choosing an airport, a time or a description, so the form names each one and sends nothing. A time it can't read counts as none.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Report diversion");
    await userEvent.type(dialog.getByRole("textbox", { name: eta }), "in 20 minutes");
    await userEvent.click(dialog.getByRole("button", { name: "Report diversion" }));

    await waitFor(() => expect(dialog.getByText("Diversion airport is required")).toBeVisible());
    await expect(dialog.getByText("Estimated time at destination is required")).toBeVisible();
    await expect(dialog.getByText("Description is required")).toBeVisible();
    await expect(args.reportDiversion).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const AlreadyDiverted: Story = {
  decorators: [withApi({ airportService: { fetchMarkers: airportsForTheRefusal, fetchOutline: outlineOf } })],
  args: {
    reportDiversion: fn(async () => {
      throw alreadyDiverted;
    }),
  },
  parameters: {
    docs: {
      description: {
        story:
          "Report diversion is off once the flight has a diversion, but this page hadn't heard of one reported a moment earlier, from another window. The API refuses the second. The dialog stays open with what the pilot entered, and the message goes to a toast.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Report diversion");
    await userEvent.type(dialog.getByRole("combobox", { name: diversionAirport }), "JFK");
    await userEvent.keyboard("{Enter}");
    await expect(dialog.getByText("New York JFK")).toBeInTheDocument();
    await userEvent.type(dialog.getByRole("textbox", { name: eta }), formatDate(wholeMinutesFromNow(30)));
    await userEvent.tab();
    await userEvent.type(dialog.getByRole("textbox", { name: /^Description/ }), "Weather at PHL below minima.");
    await userEvent.click(dialog.getByRole("button", { name: "Report diversion" }));

    await waitFor(() =>
      expect(args.reportDiversion).toHaveBeenCalledWith(expect.objectContaining({ airportId: newYork.id })),
    );
    await expect(dialog.getByRole("textbox", { name: /^Description/ })).toHaveValue("Weather at PHL below minima.");
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const NotDiverting: Story = {
  decorators: [withApi({ airportService: { fetchMarkers: airportsWhileCancelling, fetchOutline: outlineOf } })],
  parameters: {
    docs: {
      description: { story: "The pilot changed their mind: Cancel and Escape both close it without reporting." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Report diversion");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.reportDiversion).not.toHaveBeenCalled();
  },
};
