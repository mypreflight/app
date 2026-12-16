import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { HoldDeckName, PositionSide } from "~/features/cargo-hold/model/cargoHold.model";
import {
  DrillLetter,
  HazardClass,
  PackingGroup,
  QuantityUnit,
  SpecialHandlingCode,
} from "~/features/cargo-manifest/model/cargoManifest.model";
import { DangerousGoodsLine } from "~/features/notoc/components/DangerousGoodsLine";
import { DrillModal } from "~/features/notoc/components/DrillModal";
import type { NotocDangerousGoods, NotocDrill } from "~/features/notoc/model/notoc.model";
import { dialogClosed, openedDialog } from "../../../support/modal";

const flammableLiquidDrill: NotocDrill = {
  responseCode: { drillNumber: 3, drillLetters: [DrillLetter.OtherRiskLowOrNone] },
  inherentRisk: "Flammable liquid or solid; vapours may form an explosive mixture.",
  riskToAircraftAndOccupants: "Rapid fire spread and dense smoke; heat may weaken structure and burn anyone in reach.",
  spillAndFireProcedure:
    "Contain the spill and keep every ignition source away. Fight the fire with water spray, foam, dry chemical or carbon dioxide.",
  additionalRisks: ["No significant risk beyond the drill itself."],
};

const dryIceDrill: NotocDrill = {
  responseCode: { drillNumber: 9, drillLetters: [DrillLetter.Anaesthetic] },
  inherentRisk:
    "A hazard that no other class covers, such as heat, an anaesthetic vapour, a magnetic field or harm to the environment.",
  riskToAircraftAndOccupants: "Sublimating carbon dioxide displaces the air in a closed hold and dulls anyone in it.",
  spillAndFireProcedure:
    "Ventilate and keep clear of the spill. Fight the fire with the agent suited to the surrounding material.",
  additionalRisks: ["Anaesthetic or narcotic vapour.", "Keep the hold ventilated before anyone enters it."],
};

const paint: NotocDangerousGoods = {
  awb: "172-62001133",
  unNumber: "1263",
  properShippingName: "Paint",
  hazardClass: HazardClass.FlammableLiquid,
  classOrDivision: HazardClass.FlammableLiquid,
  subsidiaryRisk: null,
  packingGroup: PackingGroup.II,
  packages: 78,
  netQuantity: { amount: 5, unit: QuantityUnit.Litres },
  radioactive: null,
  impCode: SpecialHandlingCode.FlammableLiquid,
  uldId: "AKE62014CV",
  cargoAircraftOnly: false,
  loadingPosition: { deck: HoldDeckName.Lower, compartment: 1, row: 1, side: PositionSide.Left },
  compartment: 1,
  unloadingAirport: "JFK",
  drill: flammableLiquidDrill,
};

const meta = {
  title: "Current flight/Documents/NOTOC/Emergency response drill",
  component: DrillModal,
  args: {
    drill: flammableLiquidDrill,
    subject: "Paint UN1263",
    close: fn(),
  },
  argTypes: {
    drill: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from the response code at the end of a dangerous goods or dry ice line in the NOTOC, for the pilot, in the
flight's documents and in the final loadsheet's NOTOC step. It reads out the emergency response drill for that entry: the code, the
inherent risk, the risk to the aircraft and its occupants, the spill and fire procedure, and the additional risks.

It only informs, so it has neither Cancel nor a confirm, and ⌘↵ does nothing: the close button, Escape or a press
outside closes it.
`,
      },
    },
  },
} satisfies Meta<typeof DrillModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FlammableLiquid: Story = {
  parameters: {
    docs: {
      description: {
        story: "The drill for 78 packages of paint, UN1263, in a lower-deck container: drill 3, with letter L.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Emergency response drill for Paint UN1263");

    await expect(dialog.getByText("3L")).toBeInTheDocument();
    await expect(dialog.getByText(flammableLiquidDrill.inherentRisk)).toBeInTheDocument();
    await expect(dialog.getByText(flammableLiquidDrill.riskToAircraftAndOccupants)).toBeInTheDocument();
    await expect(dialog.getByText(flammableLiquidDrill.spillAndFireProcedure)).toBeInTheDocument();
    await expect(dialog.getByRole("listitem")).toHaveTextContent("No significant risk beyond the drill itself.");
    await expect(dialog.getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual(["Close"]);
  },
};

export const DryIce: Story = {
  args: { drill: dryIceDrill, subject: "Dry ice UN1845" },
  parameters: {
    docs: {
      description: {
        story:
          "The drill for the dry ice packed with a cold-chain load: drill 9 with letter A, and two additional risks.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Emergency response drill for Dry ice UN1845");

    await expect(dialog.getByText("9A")).toBeInTheDocument();
    await expect(dialog.getByText(dryIceDrill.riskToAircraftAndOccupants)).toBeInTheDocument();
    await expect(dialog.getAllByRole("listitem").map((item) => item.textContent)).toEqual(dryIceDrill.additionalRisks);
  },
};

export const Closing: Story = {
  parameters: {
    docs: {
      description: { story: "The pilot has read the drill: the close button and Escape both close it." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Emergency response drill for Paint UN1263");

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.close).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Close" }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
  },
};

export const FromTheNotocLine: Story = {
  render: () => (
    <ul className="max-w-2xl bg-white p-6 dark:bg-gray-900">
      <DangerousGoodsLine entry={paint} hasCuratedHold />
    </ul>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "The paint's line in the NOTOC: pressing its response code opens the drill, and Escape takes the pilot back to the line.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Emergency response drill 3L for Paint" }));

    const dialog = await openedDialog(canvasElement, "Emergency response drill for Paint UN1263");
    await expect(dialog.getByText(flammableLiquidDrill.spillAndFireProcedure)).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");

    await dialogClosed(canvasElement);
  },
};
