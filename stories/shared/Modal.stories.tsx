import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Button,
  Label,
  Modal,
  ModalBody,
  ModalHeader,
  Radio,
  Select,
  Textarea,
  TextInput,
  ToggleSwitch,
} from "flowbite-react";
import React, { useState } from "react";
import { HiOutlineTrash } from "react-icons/hi";
import { HiExclamationTriangle } from "react-icons/hi2";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { type Flight, FlightStatus } from "~/features/flight";
import { FlightStatusBadge } from "~/features/flight/components/Flight/FlightStatusBadge";
import { STATED_CANCELLATION_REASONS } from "~/features/flight/model/cancellation.model";
import { toHuman } from "~/i18n/translate";
import { useModalSkyTimezone } from "~/shared/lib/modalSky";
import type { SkyPhase } from "~/shared/lib/skyPhase";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";
import { flightFixture } from "../fixtures/flights";

type Sky = SkyPhase | "auto";

type SceneArgs = {
  flight: Flight;
  sky: Sky;
  checkIn: () => Promise<void>;
  cancel: (body: { reason: string; flyAgain: boolean }) => Promise<void>;
  removeGate: (gate: string) => Promise<void>;
};

type Open = "checkIn" | "cancel" | "gate" | null;

const answerAfter = (ms: number) => () => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

const ESTIMATES = [
  ["Est. off-block", "10:25"],
  ["Est. takeoff", "10:41"],
  ["Est. arrival", "12:21"],
  ["Est. on-block", "12:28"],
];

const LEG_CHOICES = [
  { again: true, label: "Fly it again", text: "It goes back to Ready, so the same pilot or another can check in." },
  { again: false, label: "Drop it", text: "It ends as Cancelled. On a rotation, the rotation moves on." },
];

type ConsequenceProps = {
  children: React.ReactNode;
};

function Consequence({ children }: ConsequenceProps) {
  return (
    <div
      role="note"
      className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
    >
      <HiExclamationTriangle aria-hidden={true} className="mt-0.5 size-4 shrink-0 text-red-700 dark:text-red-300" />
      <p>{children}</p>
    </div>
  );
}

function Scene({ flight, sky, checkIn, cancel, removeGate }: SceneArgs) {
  const [status, setStatus] = useState(flight.status);
  const [gates, setGates] = useState(["A10", "A11", "A12"]);
  const [gate, setGate] = useState("A12");
  const [open, setOpen] = useState<Open>(null);
  const [pending, setPending] = useState(false);
  const [reason, setReason] = useState("");
  const [flyAgain, setFlyAgain] = useState(true);
  const [reasonMissing, setReasonMissing] = useState(false);

  const departure = flight.departureAirport;
  useModalSkyTimezone(departure.timezone);
  const skyProps = sky === "auto" ? {} : { "data-sky": sky };

  const close = () => {
    if (!pending) {
      setOpen(null);
    }
  };

  const run = async (action: () => Promise<void>, after: () => void) => {
    setPending(true);
    try {
      await action();
      after();
      setOpen(null);
    } finally {
      setPending(false);
    }
  };

  const openCancel = () => {
    setReason("");
    setFlyAgain(true);
    setReasonMissing(false);
    setOpen("cancel");
  };

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-lg font-bold text-gray-900 dark:text-white">{flight.flightNumber}</p>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {departure.iataCode} to {flight.destinationAirport.iataCode}
            </p>
          </div>
          <FlightStatusBadge status={status} size="sm" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {status === FlightStatus.Ready && (
            <Button color="indigo" onClick={() => setOpen("checkIn")}>
              Check in
            </Button>
          )}
          {status === FlightStatus.CheckedIn && (
            <Button color="lightDanger" onClick={openCancel}>
              Cancel flight
            </Button>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
        <h3 className="text-xs font-semibold tracking-wide text-gray-500 uppercase dark:text-gray-400">
          Gates at {departure.iataCode}
        </h3>
        <ul className="mt-2">
          {gates.map((name) => (
            <li key={name} className="flex items-center justify-between gap-3 py-2">
              <span className="font-mono text-sm font-bold text-gray-900 dark:text-white">{name}</span>
              <Button
                size="xs"
                color="lightDanger"
                aria-label={`Remove gate ${name}`}
                onClick={() => {
                  setGate(name);
                  setOpen("gate");
                }}
              >
                <HiOutlineTrash aria-hidden={true} className="me-1.5 size-4" />
                Remove
              </Button>
            </li>
          ))}
          {gates.length === 0 && <li className="py-2 text-sm text-gray-500 dark:text-gray-400">No gates left.</li>}
        </ul>
      </section>

      <Modal show={open === "checkIn"} size="xl" dismissible={true} onClose={close} {...skyProps}>
        <ModalHeader>Check in</ModalHeader>
        <ModalBody>
          <p className="mb-5 text-sm text-gray-600 dark:text-gray-400">
            Enter the times visible on the “estimated” section of your operational flight plan.
          </p>
          <ToggleSwitch checked={true} label="Move later times with off-block" onChange={() => {}} />
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ESTIMATES.map(([label, value], index) => (
              <div key={label}>
                <Label htmlFor={`estimate-${index}`} className="mb-1 block text-xs">
                  {label}
                </Label>
                <TextInput id={`estimate-${index}`} defaultValue={value} className="font-mono" />
              </div>
            ))}
          </div>
        </ModalBody>
        <ModalActions
          cancel={{ onClick: close }}
          confirm={{
            label: "Check in",
            onClick: () => void run(checkIn, () => setStatus(FlightStatus.CheckedIn)),
            trailing: <span className="font-mono font-bold">{flight.flightNumber}</span>,
          }}
          pending={pending}
          pendingLabel="Checking in…"
        />
      </Modal>

      <Modal show={open === "cancel"} size="lg" dismissible={true} onClose={close} {...skyProps}>
        <ModalHeader>Cancel flight</ModalHeader>
        <ModalBody>
          <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
            It stays in the history with its reason. Only the captain and Operations see the reason and the note.
          </p>
          <Label htmlFor="cancel-reason" className="mb-1 block">
            Reason
          </Label>
          <Select
            id="cancel-reason"
            value={reason}
            color={reasonMissing ? "failure" : undefined}
            aria-invalid={reasonMissing}
            aria-describedby={reasonMissing ? "cancel-reason-error" : undefined}
            onChange={(event) => {
              setReason(event.target.value);
              setReasonMissing(false);
            }}
          >
            <option value="">Choose a reason</option>
            {STATED_CANCELLATION_REASONS.map((value) => (
              <option key={value} value={value}>
                {toHuman.flight.cancellationReason(value)}
              </option>
            ))}
          </Select>
          {reasonMissing && (
            <p id="cancel-reason-error" className="mt-1.5 text-sm text-red-700 dark:text-red-400">
              Choose a reason.
            </p>
          )}
          <Label htmlFor="cancel-note" className="mt-4 mb-1 block">
            Note
          </Label>
          <Textarea id="cancel-note" rows={2} placeholder="What happened? Up to 280 characters." />
          <fieldset className="mt-4 flex flex-col gap-2">
            <legend className="mb-2 text-sm font-medium text-gray-900 dark:text-white">After cancelling</legend>
            {LEG_CHOICES.map((choice) => {
              const id = `cancel-leg-${choice.again ? "again" : "drop"}`;
              return (
                <label key={id} htmlFor={id} className="flex cursor-pointer items-start gap-3 text-sm">
                  <Radio
                    id={id}
                    name="cancel-leg"
                    className="mt-1"
                    checked={flyAgain === choice.again}
                    onChange={() => setFlyAgain(choice.again)}
                  />
                  <span>
                    <span className="block font-medium text-gray-900 dark:text-white">{choice.label}</span>
                    <span className="block text-gray-600 dark:text-gray-400">{choice.text}</span>
                  </span>
                </label>
              );
            })}
          </fieldset>
          <Consequence>
            The flight ends here, and the aircraft and the pilot are back at {departure.iataCode}.
          </Consequence>
        </ModalBody>
        <ModalActions
          cancel={{ label: "Keep flight", onClick: close }}
          confirm={{
            label: "Cancel flight",
            tone: "danger",
            onClick: () => {
              if (!reason) {
                setReasonMissing(true);
                return;
              }
              void run(
                () => cancel({ reason, flyAgain }),
                () => setStatus(flyAgain ? FlightStatus.Ready : FlightStatus.Cancelled),
              );
            },
          }}
          pending={pending}
          pendingLabel="Cancelling…"
        />
      </Modal>

      <Modal show={open === "gate"} size="md" dismissible={true} onClose={close} {...skyProps}>
        <ModalHeader>Remove gate</ModalHeader>
        <ModalBody>
          <p className="text-sm">
            Remove gate <span className="font-mono font-bold text-gray-900 dark:text-white">{gate}</span>?
          </p>
          <Consequence>This cannot be undone.</Consequence>
        </ModalBody>
        <ModalActions
          cancel={{ onClick: close }}
          confirm={{
            label: "Remove gate",
            tone: "danger",
            icon: HiOutlineTrash,
            onClick: () =>
              void run(
                () => removeGate(gate),
                () => setGates((list) => list.filter((item) => item !== gate)),
              ),
          }}
          pending={pending}
          pendingLabel="Removing…"
        />
      </Modal>
    </div>
  );
}

async function dialogNamed(canvasElement: HTMLElement, name: RegExp) {
  const body = within(canvasElement.ownerDocument.body);
  return within(await body.findByRole("dialog", { name }, { timeout: 3000 }));
}

async function dialogGone(canvasElement: HTMLElement) {
  await waitFor(() => expect(canvasElement.ownerDocument.querySelector('[role="dialog"]')).toBeNull(), {
    timeout: 5000,
  });
}

const meta = {
  title: "Shared/Modal",
  render: (args) => <Scene {...args} />,
  args: {
    flight: flightFixture({ status: FlightStatus.Ready }),
    sky: "auto",
    checkIn: fn(answerAfter(1100)),
    cancel: fn(answerAfter(1100)),
    removeGate: fn(answerAfter(900)),
  },
  argTypes: {
    flight: { control: false },
    sky: {
      control: "inline-radio",
      options: ["auto", "dawn", "day", "dusk", "night"],
      description: "The band's sky. Auto follows the local time at the departure airport.",
    },
    checkIn: { control: false },
    cancel: { control: false },
    removeGate: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Every modal in the app: Flowbite's \`Modal\` with the app theme, a \`ModalHeader\` holding the title, a
\`ModalBody\`, and \`ModalActions\` for the tray. The look and the motion come from the theme and from
\`installModalEntrance\`, so a modal gets them without any props of its own.

- **Band.** The header is a sky that follows the local time at the departure airport of the flight on screen, or the
  pilot's own time elsewhere: dawn, day, dusk or night, with clouds drifting behind a still aircraft. A modal whose
  confirm is \`tone: "danger"\` takes a red band with a warning sign and no sky. While the confirm is pending, a line
  sweeps along the band's foot.
- **Tray.** The actions sit on a tinted tray. Cancel shows Esc when Escape closes the modal. A routine confirm shows
  ⌘↵ (Ctrl↵ off Apple devices) and takes it; a red one never does. The caps hide on touch screens and in narrow
  modals.
- **Opening.** The panel grows out of the control that opened it, wearing that control's colour for its first frames,
  and the tray rises in after the body.
- **Closing.** When the modal goes, a copy of it folds back into the control that opened it. When that control has
  gone, as after Check in, the copy fades where it stands.
- **Reduced motion.** The panel only fades in and out, and the clouds stand still.
`,
      },
    },
  },
} satisfies Meta<SceneArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A Ready flight and a gate list to try every flow by hand: check in, then cancel and fly it again, or remove gates.",
      },
    },
  },
};

export const CheckIn: Story = {
  parameters: {
    docs: {
      description: {
        story: "A flight that is Ready. Check in opens a routine modal with the sky band and ⌘↵ on its confirm.",
      },
    },
  },
  play: async ({ canvasElement, canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Check in" }));
    const dialog = await dialogNamed(canvasElement, /Check in/);
    await userEvent.click(dialog.getByRole("button", { name: /^Check in/ }));
    await waitFor(() => expect(args.checkIn).toHaveBeenCalled());
    await dialogGone(canvasElement);
    await expect(canvas.getByText(/checked in/i)).toBeInTheDocument();
  },
};

export const CancelFlight: Story = {
  args: { flight: flightFixture({ status: FlightStatus.CheckedIn }) },
  parameters: {
    docs: {
      description: {
        story: "A checked-in flight. Cancel flight opens a red modal that needs a reason before it cancels.",
      },
    },
  },
  play: async ({ canvasElement, canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Cancel flight" }));
    const dialog = await dialogNamed(canvasElement, /Cancel/);
    await userEvent.click(dialog.getByRole("button", { name: "Cancel flight" }));
    await expect(await dialog.findByText("Choose a reason.")).toBeInTheDocument();
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: "Reason" }), STATED_CANCELLATION_REASONS[0]);
    await userEvent.click(dialog.getByRole("button", { name: "Cancel flight" }));
    await waitFor(() => expect(args.cancel).toHaveBeenCalledWith(expect.objectContaining({ flyAgain: true })));
    await dialogGone(canvasElement);
    await expect(canvas.getByRole("button", { name: "Check in" })).toBeInTheDocument();
  },
};

export const RemoveGate: Story = {
  parameters: {
    docs: {
      description: {
        story: "A list Operations edits. Remove opens a red modal; the row goes once the gate is removed.",
      },
    },
  },
  play: async ({ canvasElement, canvas, args }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Remove gate A12" }));
    const dialog = await dialogNamed(canvasElement, /Remove/);
    await userEvent.click(dialog.getByRole("button", { name: "Remove gate" }));
    await waitFor(() => expect(args.removeGate).toHaveBeenCalledWith("A12"));
    await dialogGone(canvasElement);
    await waitFor(() => expect(canvas.queryByText("A12")).toBeNull());
  },
};
