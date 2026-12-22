import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { BriefingDocumentText } from "~/features/flight/components/Briefing/BriefingDocumentText";
import { ofpHtml, runwayAnalysisHtml } from "~/features/flight/model/mapper/simbriefDocument.mapper";
import { RawHtml } from "~/shared/ui/RawHtml";
import { natOfp } from "../../fixtures/documents";
import { atWidth } from "../../support/frames";

const SIDE_PANEL_TEXT_WIDTH = 646;
const BESIDE_SIDE_MENU_TEXT_WIDTH = 390;
const WIDE_PAGE_TEXT_WIDTH = 1100;
const PHONE_TEXT_WIDTH = 316;
const TABLET = { viewport: { value: "tablet", isRotated: false } };
const PHONE = { viewport: { value: "mobile2", isRotated: false } };

const meta = {
  title: "Current flight/Documents/SimBrief text",
  component: BriefingDocumentText,
  globals: TABLET,
  args: {
    children: <RawHtml html={ofpHtml(natOfp.ofpContent)} />,
  },
  parameters: {
    docs: {
      description: {
        component:
          "SimBrief's OFP and runway analysis as SimBrief laid them out, column for column, sized to the width they are shown in: the briefing's side panel, a finished flight's Documents view and Operations' OFP page. The text fits SimBrief's 69 columns to the width, up to 16 px. On a phone it stops at 11 px and scrolls sideways.",
      },
    },
  },
} satisfies Meta<typeof BriefingDocumentText>;

export default meta;

type Story = StoryObj<typeof meta>;

function textBox(canvasElement: HTMLElement): HTMLElement {
  const box = canvasElement.querySelector<HTMLElement>(".\\@container > div");
  if (box === null) throw new Error("The SimBrief text box is not rendered");

  return box;
}

function fontSize(canvasElement: HTMLElement): number {
  const pre = textBox(canvasElement).querySelector("pre") ?? textBox(canvasElement);

  return Number.parseFloat(getComputedStyle(pre).fontSize);
}

async function expectFits(canvasElement: HTMLElement) {
  const box = textBox(canvasElement);
  await expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
}

export const SidePanel: Story = {
  decorators: [atWidth(SIDE_PANEL_TEXT_WIDTH)],
  parameters: {
    docs: { description: { story: "The OFP in the briefing's side panel: the text fills the panel's width." } },
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText(/PLANNED FUEL/)).toBeInTheDocument();
    await expectFits(canvasElement);
    await expect(fontSize(canvasElement)).toBeGreaterThan(15);
    await expect(fontSize(canvasElement)).toBeLessThanOrEqual(16);
  },
};

export const BesideTheSideMenu: Story = {
  decorators: [atWidth(BESIDE_SIDE_MENU_TEXT_WIDTH)],
  parameters: {
    docs: {
      description: {
        story:
          "A finished flight's OFP, or Operations' OFP page, on a tablet in portrait with the side menu's panel open, which leaves the text a column under 400 px wide. The text shrinks below 11 px to fit it rather than scroll sideways.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText(/PLANNED FUEL/)).toBeInTheDocument();
    await expectFits(canvasElement);
    await expect(fontSize(canvasElement)).toBeLessThan(11);
  },
};

export const WidePage: Story = {
  decorators: [atWidth(WIDE_PAGE_TEXT_WIDTH)],
  parameters: {
    docs: {
      description: {
        story:
          "A finished flight's OFP on a wide screen with the side menu's panel hidden. The text stops at 16 px, the size it has in the briefing's side panel, rather than fill the page.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText(/PLANNED FUEL/)).toBeInTheDocument();
    await expectFits(canvasElement);
    await expect(fontSize(canvasElement)).toBe(16);
  },
};

export const RunwayAnalysis: Story = {
  decorators: [atWidth(BESIDE_SIDE_MENU_TEXT_WIDTH)],
  args: {
    children: <RawHtml html={runwayAnalysisHtml(natOfp.runwayAnalysis)} />,
  },
  parameters: {
    docs: {
      description: {
        story:
          "SimBrief's takeoff and landing report beside the side menu's panel. It is plain text, so each of its lines is kept as a line and its columns stay aligned.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const report = await within(canvasElement).findByText(/LANDING DATA/);
    const lineHeight = Number.parseFloat(getComputedStyle(report).lineHeight);

    await expectFits(canvasElement);
    await expect(Math.round(report.getBoundingClientRect().height / lineHeight)).toBe(
      natOfp.runwayAnalysis.split("\n").length,
    );
  },
};

export const OnAPhone: Story = {
  globals: PHONE,
  decorators: [atWidth(PHONE_TEXT_WIDTH)],
  parameters: {
    docs: {
      description: {
        story:
          "The OFP in the side panel on a phone, where the panel spans the screen. The text stops at 11 px and scrolls sideways.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText(/PLANNED FUEL/)).toBeInTheDocument();
    await expect(fontSize(canvasElement)).toBe(11);
    await expect(textBox(canvasElement).scrollWidth).toBeGreaterThan(textBox(canvasElement).clientWidth);
  },
};
