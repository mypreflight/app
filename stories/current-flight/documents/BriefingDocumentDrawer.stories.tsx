import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { BriefingDocumentDrawer } from "~/features/flight/components/Briefing/BriefingDocumentDrawer";

const meta = {
  title: "Current flight/Documents/Document panel",
  component: BriefingDocumentDrawer,
  args: {
    title: "Runway analysis",
    width: "document",
    onClose: fn(),
    children: <p className="font-mono text-sm">EDDF 07C · 4,000 m × 60 m · 072° M · asphalt · elevation 111 m</p>,
  },
  argTypes: {
    width: { control: "inline-radio", options: ["document", "wide"] },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 420 },
      description: {
        component:
          "The panel every briefing document opens in, at the right over a dimmed page. It grows out of the button that opened it and folds back into it, like a modal, and its title sits on the same band of sky. Focus moves into it when it opens; Escape, the close button or a click on the page closes it, and focus returns to the button that opened it. Cabin, Cargo and Emergencies use the wide panel.",
      },
    },
  },
} satisfies Meta<typeof BriefingDocumentDrawer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Document: Story = {
  play: async ({ canvasElement, args }) => {
    const body = within(canvasElement.ownerDocument.body);
    const panel = body.getByRole("dialog", { name: "Runway analysis" });
    await waitFor(() => expect(panel).toContainElement(canvasElement.ownerDocument.activeElement as HTMLElement));

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
};

export const Wide: Story = {
  args: { title: "Cargo", width: "wide" },
};

export const OpensFromItsButton: Story = {
  render: (args) => {
    const [open, setOpen] = useState(false);
    return (
      <div className="flex min-h-screen items-start gap-2 bg-gray-50 p-6 dark:bg-gray-900">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex cursor-pointer items-center rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
        >
          Runway analysis
        </button>
        {open && (
          <BriefingDocumentDrawer
            {...args}
            onClose={() => {
              args.onClose();
              setOpen(false);
            }}
          />
        )}
      </div>
    );
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const opener = canvas.getByRole("button", { name: "Runway analysis" });

    await userEvent.click(opener);
    const panel = await body.findByRole("dialog", { name: "Runway analysis" });
    await waitFor(() => expect(panel).toContainElement(canvasElement.ownerDocument.activeElement as HTMLElement));

    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
    await waitFor(() => expect(body.queryByRole("dialog", { name: "Runway analysis" })).toBeNull());
    await expect(opener).toHaveFocus();
  },
};
