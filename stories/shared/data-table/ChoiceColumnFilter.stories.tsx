import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, screen, userEvent } from "storybook/test";
import { ChoiceColumnFilter } from "~/shared/ui/DataTable/ChoiceColumnFilter";
import { atWidth } from "../../support/frames";

const OPTIONS = [
  { value: "bos", label: "Boston", detail: "BOS", keywords: ["KBOS"] },
  { value: "fra", label: "Frankfurt", detail: "FRA", keywords: ["EDDF"] },
  { value: "jfk", label: "New York", detail: "JFK", keywords: ["KJFK"] },
];

function Choice() {
  const [values, setValues] = useState<string[]>([]);

  return (
    <ChoiceColumnFilter
      label="Airport"
      restingValue="Any airport"
      options={OPTIONS}
      values={values}
      onChange={setValues}
      searchPlaceholder="Name or code"
      emptyMessage="No airport by that name."
    />
  );
}

const meta = {
  title: "Shared/Data table/Choice filter",
  component: Choice,
  decorators: [atWidth(220)],
  parameters: {
    docs: {
      description: {
        component:
          "A column header that filters by one or several values, kept until they are cleared. A long list gets a search field that also matches words the option doesn't show, such as an ICAO code.",
      },
    },
  },
} satisfies Meta<typeof Choice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SeveralChosen: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Airport/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: /Boston/ }));
    await userEvent.click(screen.getByRole("checkbox", { name: /Frankfurt/ }));
    await expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    await expect(screen.queryAllByRole("checkbox", { checked: true })).toHaveLength(0);
    await expect(canvas.getByRole("button", { name: /^Airport/ })).toHaveTextContent("Any airport");
  },
};

export const FoundByCode: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Airport/ }));
    await userEvent.type(await screen.findByPlaceholderText("Name or code"), "eddf");
    await expect(screen.getAllByRole("checkbox")).toHaveLength(1);
    await userEvent.type(screen.getByPlaceholderText("Name or code"), "zz");
    await expect(await screen.findByText("No airport by that name.")).toBeVisible();
  },
};
