import { isSkyPhase, modalSkyPhase } from "~/shared/lib/modalSky";
import { hideTrigger, type MorphParts, morphIn, morphOut } from "~/shared/lib/morphDialog";

const activatorSelector = "button, a[href], [role='button'], summary";
const ACTIVATOR_FRESH_MS = 4000;

type OpenModal = {
  panel: HTMLElement;
  trigger: HTMLElement | null;
  hidden: Animation | null;
  opening: Animation[];
  rect: DOMRect;
  scroll: number[];
  shade: string;
  canvas: boolean;
  openedAt: number;
};

let lastActivatorCenter: { x: number; y: number } | null = null;
let lastActivator: { element: HTMLElement; at: number } | null = null;
const openModals = new Set<OpenModal>();
const seenPanels = new WeakSet<HTMLElement>();

function remember(activator: Element): void {
  const rect = activator.getBoundingClientRect();
  lastActivatorCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  lastActivator = activator instanceof HTMLElement ? { element: activator, at: performance.now() } : null;
}

function rememberPointerActivator(event: PointerEvent): void {
  measureOpenModals();
  const target = event.target as Element | null;
  const activator = target?.closest?.(activatorSelector) ?? null;

  if (activator) {
    remember(activator);
    return;
  }

  lastActivatorCenter = { x: event.clientX, y: event.clientY };
  lastActivator = null;
}

function rememberKeyboardActivator(event: KeyboardEvent): void {
  measureOpenModals();

  if (event.key !== "Enter" && event.key !== " ") {
    return;
  }

  const activator = (document.activeElement as Element | null)?.closest?.(activatorSelector) ?? null;
  if (activator) {
    remember(activator);
  }
}

function freshActivator(): HTMLElement | null {
  const recent = lastActivator;
  lastActivator = null;

  if (!recent || performance.now() - recent.at > ACTIVATOR_FRESH_MS || !recent.element.isConnected) {
    return null;
  }

  return recent.element;
}

function percentWithin(center: number, start: number, size: number): number {
  if (size <= 0) {
    return 50;
  }

  return Math.min(100, Math.max(0, ((center - start) / size) * 100));
}

export function anchorPanel(panel: HTMLElement): void {
  if (!lastActivatorCenter) {
    return;
  }

  const rect = panel.getBoundingClientRect();
  panel.style.setProperty("--modal-origin-x", `${percentWithin(lastActivatorCenter.x, rect.left, rect.width)}%`);
  panel.style.setProperty("--modal-origin-y", `${percentWithin(lastActivatorCenter.y, rect.top, rect.height)}%`);
}

function veil(panel: HTMLElement, className: string): HTMLElement {
  const existing = panel.querySelector<HTMLElement>(`:scope > .${className}`);
  if (existing) {
    return existing;
  }

  const layer = document.createElement("div");
  layer.className = className;
  layer.setAttribute("aria-hidden", "true");
  panel.append(layer);
  return layer;
}

function partsOf(panel: HTMLElement, scrim: HTMLElement | null, shell: HTMLElement | null): MorphParts {
  return {
    scrim,
    shell,
    panel,
    band: panel.querySelector<HTMLElement>(".modal-header"),
    footer: panel.querySelector<HTMLElement>(".modal-actions"),
    veil: veil(panel, "modal-veil"),
    bodyVeil: veil(panel, "modal-veil-body"),
  };
}

function scrollOf(panel: HTMLElement): number[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(".modal-body"), (body) => body.scrollTop);
}

function measure(modal: OpenModal): void {
  if (!modal.panel.isConnected) {
    return;
  }

  modal.canvas = modal.panel.querySelector("canvas") !== null;

  if (modal.panel.getAnimations().length > 0) {
    return;
  }

  modal.rect = modal.panel.getBoundingClientRect();
  modal.scroll = scrollOf(modal.panel);
}

function measureOpenModals(): void {
  for (const modal of openModals) {
    measure(modal);
  }
}

function claimFocus(dialog: HTMLElement, panel: HTMLElement): void {
  dialog.setAttribute("aria-modal", "true");
  panel.tabIndex = -1;
  panel.focus({ preventScroll: true });
}

function openModal(dialog: HTMLElement, panel: HTMLElement): void {
  seenPanels.add(panel);
  claimFocus(dialog, panel);

  const asked = dialog.closest<HTMLElement>("[data-sky]")?.dataset.sky;
  panel.dataset.sky = isSkyPhase(asked) ? asked : modalSkyPhase();

  const scrim = dialog.closest<HTMLElement>(".modal-scrim");
  const parts = partsOf(panel, scrim, dialog);
  const trigger = freshActivator();
  const modal: OpenModal = {
    panel,
    trigger,
    hidden: null,
    opening: [],
    rect: panel.getBoundingClientRect(),
    scroll: [],
    canvas: false,
    openedAt: performance.now(),
    shade: scrim ? getComputedStyle(scrim).backgroundColor : "",
  };

  modal.hidden = hideTrigger(trigger);
  modal.opening = morphIn(parts, trigger);
  openModals.add(modal);

  const release = scrim ? holdScroll(scrim) : () => undefined;

  Promise.all(modal.opening.map((animation) => animation.finished))
    .then(
      () => measure(modal),
      () => undefined,
    )
    .finally(release);
}

function holdScroll(scroller: HTMLElement): () => void {
  const top = scroller.scrollTop;
  const hold = () => {
    scroller.scrollTop = top;
  };
  scroller.addEventListener("scroll", hold);
  return () => scroller.removeEventListener("scroll", hold);
}

function openPanelsWithin(node: Node): void {
  if (!(node instanceof HTMLElement) || node.closest(".modal-ghost")) {
    return;
  }

  const dialogs = node.matches('[role="dialog"]') ? [node] : Array.from(node.querySelectorAll('[role="dialog"]'));

  for (const dialog of dialogs) {
    const panel = dialog.querySelector<HTMLElement>(":scope > .modal-panel");
    if (!(dialog instanceof HTMLElement) || !panel || seenPanels.has(panel)) {
      continue;
    }

    openModal(dialog, panel);
  }
}

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function copyFieldState(from: HTMLElement, to: HTMLElement): void {
  const sources = from.querySelectorAll<Field>("input, select, textarea");
  const copies = to.querySelectorAll<Field>("input, select, textarea");

  sources.forEach((source, index) => {
    const copy = copies[index];
    if (!copy) {
      return;
    }

    copy.removeAttribute("name");
    copy.value = source.value;
    if (source instanceof HTMLInputElement && copy instanceof HTMLInputElement) {
      copy.checked = source.checked;
    }
  });
}

type ModalGhost = {
  layer: HTMLElement;
  parts: MorphParts;
};

function ghostOf(modal: OpenModal): ModalGhost {
  const { rect } = modal;
  const layer = document.createElement("div");
  layer.className = "modal-ghost";
  layer.setAttribute("aria-hidden", "true");
  layer.inert = true;

  const scrim = document.createElement("div");
  scrim.className = "modal-ghost-scrim";
  scrim.style.backgroundColor = modal.shade;

  const shell = document.createElement("div");
  shell.className = "modal-ghost-shell modal-shell";
  Object.assign(shell.style, {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });

  const panel = modal.panel.cloneNode(true) as HTMLElement;
  copyFieldState(modal.panel, panel);
  for (const marked of panel.querySelectorAll("[id], [role], [for]")) {
    marked.removeAttribute("id");
    marked.removeAttribute("role");
    marked.removeAttribute("for");
  }
  panel.removeAttribute("tabindex");
  Object.assign(panel.style, { width: "100%", height: "100%", maxHeight: "none" });

  shell.append(panel);
  layer.append(scrim, shell);
  document.body.append(layer);

  const elapsed = performance.now() - modal.openedAt;
  for (const animation of panel.getAnimations({ subtree: true })) {
    if (animation instanceof CSSAnimation && animation.animationName === "modal-sky-drift") {
      animation.currentTime = elapsed;
    }
  }

  Array.from(panel.querySelectorAll<HTMLElement>(".modal-body")).forEach((body, index) => {
    body.scrollTop = modal.scroll[index] ?? 0;
  });

  return { layer, parts: partsOf(panel, scrim, shell) };
}

function closeModal(modal: OpenModal): void {
  openModals.delete(modal);

  for (const animation of modal.opening) {
    animation.cancel();
  }

  if (modal.rect.width === 0 || modal.rect.height === 0) {
    modal.hidden?.cancel();
    return;
  }

  const { layer, parts } = ghostOf(modal);
  const fold = morphOut(parts, { target: modal.trigger, fade: false }, modal.trigger, modal.hidden, modal.canvas);
  fold.finished.then(() => layer.remove());
}

function closeDetachedModals(): void {
  for (const modal of openModals) {
    if (!modal.panel.isConnected) {
      closeModal(modal);
    }
  }
}

export function installModalEntrance(): () => void {
  const observer = new MutationObserver((records) => {
    let removed = false;

    for (const record of records) {
      removed ||= record.removedNodes.length > 0;
      for (const added of record.addedNodes) {
        openPanelsWithin(added);
      }
    }

    if (removed) {
      closeDetachedModals();
    }
  });

  document.addEventListener("pointerdown", rememberPointerActivator, true);
  document.addEventListener("keydown", rememberKeyboardActivator, true);
  window.addEventListener("resize", measureOpenModals);
  observer.observe(document.body, { childList: true, subtree: true });

  return () => {
    document.removeEventListener("pointerdown", rememberPointerActivator, true);
    document.removeEventListener("keydown", rememberKeyboardActivator, true);
    window.removeEventListener("resize", measureOpenModals);
    observer.disconnect();
  };
}
