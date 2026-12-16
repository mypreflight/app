import { Button, ModalFooter, Spinner, useModalContext } from "flowbite-react";
import React, { useEffect, useRef } from "react";
import type { IconType } from "react-icons";

type CancelAction = {
  label?: string;
  onClick: () => void;
};

type SecondaryAction = {
  label: string;
  onClick: () => void;
  icon?: IconType;
};

type ConfirmAction = {
  label: string;
  onClick?: () => void;
  type?: "button" | "submit";
  form?: string;
  tone?: "primary" | "danger";
  icon?: IconType;
  trailing?: React.ReactNode;
  disabled?: boolean;
};

type Props = {
  cancel: CancelAction;
  secondary?: SecondaryAction;
  confirm: ConfirmAction;
  pending?: boolean;
  pendingLabel?: string;
  note?: React.ReactNode;
};

function modifierKey(): string {
  if (typeof navigator === "undefined") {
    return "Ctrl";
  }

  return /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘" : "Ctrl";
}

type KeysProps = {
  keys: string[];
  onFill?: boolean;
};

function Keys({ keys, onFill = false }: KeysProps) {
  const look = onFill
    ? "bg-black/20 text-white"
    : "border border-gray-200 bg-gray-50 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300";

  return (
    <span aria-hidden={true} className="ms-1 inline-flex gap-0.5 @max-[400px]:hidden pointer-coarse:hidden">
      {keys.map((key) => (
        <kbd
          key={key}
          className={`inline-grid h-5 min-w-5 place-items-center rounded px-[5px] font-sans text-xs/none font-semibold ${look}`}
        >
          {key}
        </kbd>
      ))}
    </span>
  );
}

export function ModalActions({ cancel, secondary, confirm, pending = false, pendingLabel, note }: Props) {
  const { dismissible } = useModalContext();
  const footerRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const { label: cancelLabel = "Cancel", onClick: onCancel } = cancel;
  const { label, onClick, type = "button", form, tone = "primary", icon: Icon, trailing, disabled = false } = confirm;
  const routine = tone === "primary";
  const blocked = pending || disabled;
  const cell = "col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5";

  useEffect(() => {
    const dialog = footerRef.current?.closest<HTMLElement>('[role="dialog"]');
    if (!dialog || !routine || blocked) {
      return;
    }

    const confirmWithShortcut = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.defaultPrevented) {
        return;
      }

      event.preventDefault();
      confirmRef.current?.click();
    };

    dialog.addEventListener("keydown", confirmWithShortcut);
    return () => dialog.removeEventListener("keydown", confirmWithShortcut);
  }, [routine, blocked]);

  return (
    <ModalFooter ref={footerRef} data-tone={routine ? undefined : "danger"} data-pending={pending ? "" : undefined}>
      {note && <div className="me-auto text-xs text-gray-500 dark:text-gray-400">{note}</div>}

      <Button
        color="alternative"
        onClick={onCancel}
        disabled={pending}
        aria-keyshortcuts={dismissible ? "Escape" : undefined}
        className="gap-2"
      >
        <span>{cancelLabel}</span>
        {dismissible && <Keys keys={["Esc"]} />}
      </Button>

      {secondary && (
        <Button color="alternative" onClick={secondary.onClick} disabled={pending} className="gap-1.5">
          {secondary.icon && <secondary.icon className="size-4 shrink-0" aria-hidden={true} />}
          <span>{secondary.label}</span>
        </Button>
      )}

      <Button
        ref={confirmRef}
        type={type}
        form={form}
        color={routine ? "indigo" : "red"}
        onClick={onClick}
        disabled={blocked}
        aria-keyshortcuts={routine ? "Meta+Enter Control+Enter" : undefined}
        className={pending ? "font-semibold opacity-100" : "font-semibold"}
      >
        <span className="inline-grid">
          <span aria-hidden={pending} className={`${cell} ${pending ? "invisible" : "visible"}`}>
            {Icon && <Icon className="size-4 shrink-0" aria-hidden={true} />}
            <span>{label}</span>
            {trailing}
            {routine && <Keys keys={[modifierKey(), "↵"]} onFill={true} />}
          </span>
          {pending && (
            <span className={cell}>
              <Spinner size="sm" light={true} />
              <span>{pendingLabel ?? label}</span>
            </span>
          )}
        </span>
      </Button>
    </ModalFooter>
  );
}
