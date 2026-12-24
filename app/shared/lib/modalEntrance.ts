import { isSkyPhase, modalSkyPhase } from "~/shared/lib/modalSky";
import { growsFrom, hideTrigger, type MorphOrigin, type MorphParts, morphIn, morphOut } from "~/shared/lib/morphDialog";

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

let lastActivator: { element: HTMLElement; at: number } | null = null;
let lastPoint: { x: number; y: number; at: number } | null = null;
const openModals = new Set<OpenModal>();
const seenPanels = new WeakSet<HTMLElement>();

function remember(activator: Element): void {
  lastActivator = activator instanceof HTMLElement ? { element: activator, at: performance.now() } : null;
  lastPoint = null;
}

function rememberPointerActivator(event: PointerEvent): void {
  measureOpenModals();
  const target = event.target as Element | null;
  const activator = target?.closest?.(activatorSelector) ?? null;

  if (activator) {
    remember(activator);
    return;
  }

  lastActivator = null;
  lastPoint = { x: event.clientX, y: event.clientY, at: performance.now() };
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

export function takeOrigin(): MorphOrigin | null {
  const activator = freshActivator();
  if (activator) {
    return activator;
  }

  const point = lastPoint;
  lastPoint = null;

  if (!point || performance.now() - point.at > ACTIVATOR_FRESH_MS) {
    return null;
  }

  return new DOMRect(point.x - 10, point.y - 10, 20, 20);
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

function ghostOf(modal: OpenModal): { layer: HTMLElement; parts: MorphParts } {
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

export type PanelMotion = {
  origin: MorphOrigin | null;
  opening: Animation[];
};

function scripted(panel: HTMLElement): Animation[] {
  return panel
    .getAnimations({ subtree: true })
    .filter((animation) => !(animation instanceof CSSAnimation || animation instanceof CSSTransition));
}

export function growPanel(panel: HTMLElement, origin: MorphOrigin | null): Animation[] {
  for (const animation of scripted(panel)) {
    animation.cancel();
  }

  const opening = morphIn(partsOf(panel, null, null), origin);
  const settle = () => {
    if (!scripted(panel).some((animation) => animation.playState === "running")) {
      delete panel.dataset.growing;
    }
  };

  panel.dataset.growing = "";
  Promise.all(opening.map((animation) => animation.finished)).then(settle, settle);
  return opening;
}

function growthSoFar(panel: HTMLElement, opening: Animation[]): number | null {
  const growth = opening.find(
    (animation) =>
      animation.effect instanceof KeyframeEffect &&
      animation.effect.target === panel &&
      animation.playState === "running",
  );
  const elapsed = growth?.currentTime;
  return typeof elapsed === "number" ? elapsed : null;
}

const HANDOVER = 120;

function rewind(
  animations: Animation[],
  elapsed: number,
  cover: HTMLElement | null,
  trigger: HTMLElement | null,
): Promise<void> {
  for (const animation of animations) {
    animation.effect?.updateTiming({ fill: "both" });
    animation.currentTime = elapsed;
    animation.reverse();
  }

  const handover: Animation[] = [];

  if (cover) {
    const duration = Math.min(HANDOVER, elapsed / 3);
    const timing = { duration, delay: elapsed - duration, easing: "ease-out" };
    handover.push(cover.animate([{ opacity: 1 }, { opacity: 0 }], { ...timing, fill: "forwards" }));

    if (trigger) {
      handover.push(trigger.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, fill: "backwards" }));
    }
  }

  return Promise.all([...animations, ...handover].map((animation) => animation.finished)).then(
    () => undefined,
    () => undefined,
  );
}

export function foldPanel(panel: HTMLElement, { origin, opening }: PanelMotion): Promise<void> {
  const elapsed = growthSoFar(panel, opening);

  if (elapsed !== null) {
    return rewind(opening, elapsed, growsFrom(origin) ? panel : null, null);
  }

  const target = origin instanceof HTMLElement ? origin : null;
  const fold = morphOut(partsOf(panel, null, panel), { target, fade: false }, null, null, false);

  return Promise.all([...fold.played, ...fold.landed].map((animation) => animation.finished)).then(
    () => undefined,
    () => undefined,
  );
}

function closeModal(modal: OpenModal): void {
  openModals.delete(modal);
  const elapsed = growthSoFar(modal.panel, modal.opening);

  for (const animation of modal.opening) {
    animation.cancel();
  }

  if (modal.rect.width === 0 || modal.rect.height === 0) {
    modal.hidden?.cancel();
    return;
  }

  const { layer, parts } = ghostOf(modal);

  if (elapsed !== null && !modal.canvas) {
    const grew = growsFrom(modal.trigger);
    modal.hidden?.cancel();
    rewind(morphIn(parts, modal.trigger), elapsed, grew ? parts.shell : null, grew ? modal.trigger : null).then(() =>
      layer.remove(),
    );
    return;
  }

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
