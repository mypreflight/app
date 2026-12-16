import React from "react";
import { twMerge } from "tailwind-merge";

export type LoadsheetVariant = "preliminary" | "final";

export type VariantSwitchSize = "sm" | "md";

const TRACKS: Record<VariantSwitchSize, string> = {
  sm: "rounded-md",
  md: "rounded-lg",
};

const BUTTONS: Record<VariantSwitchSize, string> = {
  sm: "rounded px-1.5 py-0.5 text-2xs tracking-wider",
  md: "rounded-md px-2.5 py-1 text-xs tracking-widest",
};

type Props = {
  value: LoadsheetVariant;
  onChange: (variant: LoadsheetVariant) => void;
  hasPreliminary: boolean;
  hasFinal: boolean;
  size?: VariantSwitchSize;
};

export function VariantSwitch({ value, onChange, hasPreliminary, hasFinal, size = "md" }: Props) {
  return (
    <div className={twMerge("inline-flex bg-gray-100 p-0.5 dark:bg-gray-800", TRACKS[size])}>
      <SwitchButton
        label="Preliminary"
        active={value === "preliminary"}
        disabled={!hasPreliminary}
        size={size}
        onClick={() => onChange("preliminary")}
      />
      <SwitchButton
        label="Final"
        active={value === "final"}
        disabled={!hasFinal}
        size={size}
        onClick={() => onChange("final")}
      />
    </div>
  );
}

type SwitchButtonProps = {
  label: string;
  active: boolean;
  disabled: boolean;
  size: VariantSwitchSize;
  onClick: () => void;
};

function SwitchButton({ label, active, disabled, size, onClick }: SwitchButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`cursor-pointer font-bold uppercase transition ${BUTTONS[size]} ${
        active
          ? "bg-white text-indigo-600 dark:bg-gray-900 dark:text-indigo-300"
          : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
      } disabled:cursor-not-allowed disabled:text-gray-300 dark:disabled:text-gray-600`}
    >
      {label}
    </button>
  );
}
