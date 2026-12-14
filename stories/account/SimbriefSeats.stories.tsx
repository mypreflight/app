import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { SimbriefSeatsPanel } from "~/features/user/components/SimbriefSeatsPanel";
import type { SimbriefSettingsResponse } from "~/features/user/request";
import { atWidth } from "../support/frames";

type SimbriefArgs = {
  settings: SimbriefSettingsResponse | null;
  loadFailed: boolean;
  saveFailure: string | null;
  onChange: (refused: boolean) => void;
};

const ACCOUNT_COLUMN = 576;

function InteractivePanel({ settings: initial, loadFailed, saveFailure, onChange }: SimbriefArgs) {
  const [settings, setSettings] = useState(initial);

  return (
    <SimbriefSeatsPanel
      simbrief={{
        settings,
        loadFailed,
        saveFailure,
        changeRefusal: (refused) => {
          onChange(refused);
          setSettings((current) => current && { ...current, refusePlansAboveSeatCapacity: refused });
        },
      }}
    />
  );
}

const meta = {
  title: "Account/Plans with more passengers than seats",
  render: (args) => (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
      <InteractivePanel {...args} />
    </div>
  ),
  decorators: [atWidth(ACCOUNT_COLUMN)],
  args: {
    settings: { refusePlansAboveSeatCapacity: false },
    loadFailed: false,
    saveFailure: null,
    onChange: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "Below the SimBrief pilot ID on the account page, shown to Cabin crew only. SimBrief plans against a generic cabin, so a plan can carry more passengers than the aircraft's cabin layout seats. Off, the import asks each time whether to take such a plan; on, it refuses them. Operations have no such setting and always choose.",
      },
    },
  },
} satisfies Meta<SimbriefArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AskEachTime: Story = {
  parameters: {
    docs: {
      description: {
        story: "Where every pilot starts: a plan with more passengers than seats is offered to accept or reject.",
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("switch", { name: "Refuse plans with more passengers than seats" });

    await userEvent.click(toggle);

    await expect(args.onChange).toHaveBeenCalledWith(true);
    await expect(canvas.getByText(/Such a plan is refused at import/)).toBeInTheDocument();
  },
};

export const Refused: Story = {
  args: { settings: { refusePlansAboveSeatCapacity: true } },
  parameters: {
    docs: {
      description: {
        story: "The pilot wants every plan to fit the cabin, so the import refuses one that doesn't.",
      },
    },
  },
};

export const Loading: Story = {
  args: { settings: null },
  parameters: {
    docs: {
      description: { story: "While the setting loads, the switch holds its place without showing a value." },
    },
  },
};

export const LoadFailed: Story = {
  args: { settings: null, loadFailed: true },
  parameters: {
    docs: {
      description: { story: "The setting could not be read, so the row says how to recover." },
    },
  },
};

export const SaveFailed: Story = {
  args: { saveFailure: "That choice couldn’t be saved. Try again in a moment." },
  parameters: {
    docs: {
      description: { story: "A change was rejected or never arrived. The switch has gone back to the saved value." },
    },
  },
};
