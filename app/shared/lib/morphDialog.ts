import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

const SPRING =
  "linear(0, 0.0165, 0.0596, 0.1212, 0.1946, 0.2743, 0.3563, 0.4375, 0.5154, 0.5884, 0.6556, 0.7163, 0.7703, 0.8176, 0.8584, 0.8932, 0.9224, 0.9465, 0.9661, 0.9817, 0.9938, 1.003, 1.0098, 1.0145, 1.0175, 1.0192, 1.0199, 1.0198, 1.019, 1.0179, 1.0165, 1.0149, 1.0133, 1.0117, 1.0101, 1.0086, 1.0072, 1.006, 1.0049, 1.0039, 1.003, 1.0023, 1.0017, 1.0012, 1)";
const ENTER = "cubic-bezier(0.16, 1, 0.3, 1)";
const FOLD = "cubic-bezier(0.4, 0, 0.2, 1)";
const NO_LIFT = "drop-shadow(0 0 0 rgb(0 0 0 / 0)) drop-shadow(0 0 0 rgb(0 0 0 / 0))";

export type MorphParts = {
  scrim: HTMLElement | null;
  shell: HTMLElement | null;
  panel: HTMLElement;
  band: HTMLElement | null;
  footer: HTMLElement | null;
  veil: HTMLElement;
  bodyVeil: HTMLElement;
};

export type MorphLanding = {
  target: Element | null;
  fade: boolean;
};

type Box = { x: number; y: number; w: number; h: number; r: number };

export type MorphOrigin = Element | DOMRect;

function box(element: MorphOrigin): Box {
  if (element instanceof DOMRect) {
    return {
      x: element.x,
      y: element.y,
      w: element.width,
      h: element.height,
      r: Math.min(element.width, element.height) / 2,
    };
  }

  const rect = element.getBoundingClientRect();
  const radius = Number.parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
  return { x: rect.left, y: rect.top, w: rect.width, h: rect.height, r: radius };
}

function full(panel: Box) {
  return { clipPath: `inset(0px 0px 0px 0px round ${panel.r}px)`, transform: "translate(0px, 0px) scale(1, 1)" };
}

function windowOnto(target: Box, panel: Box) {
  const sx = target.w > panel.w ? target.w / panel.w : 1;
  const sy = target.h > panel.h ? target.h / panel.h : 1;
  const w = Math.min(target.w / sx, panel.w);
  const h = Math.min(target.h / sy, panel.h);
  const left = (panel.w - w) / 2;
  const round = Math.min(target.r / sx, h / 2);
  const tx = target.x + (target.w - w * sx) / 2 - panel.x - left * sx;
  const ty = target.y + (target.h - h * sy) / 2 - panel.y;

  return {
    clipPath: `inset(0px ${panel.w - left - w}px ${panel.h - h}px ${left}px round ${round}px)`,
    transform: `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})`,
  };
}

function surfaceOf(element: MorphOrigin, paper: string) {
  if (element instanceof DOMRect) {
    return { backgroundColor: paper, boxShadow: "none" };
  }

  const style = getComputedStyle(element);
  const fill = style.backgroundColor;
  const clear = !fill || fill === "transparent" || fill === "rgba(0, 0, 0, 0)";
  const edge = Number.parseFloat(style.borderTopWidth) > 0 ? `inset 0 0 0 1px ${style.borderTopColor}` : "none";

  return { backgroundColor: clear ? paper : fill, boxShadow: edge };
}

function bandBottom(parts: MorphParts): string {
  return `${parts.band ? parts.band.offsetHeight - 1 : 0}px`;
}

function liftOf(shell: HTMLElement | null): string | null {
  if (!shell) {
    return null;
  }

  const lift = getComputedStyle(shell).getPropertyValue("--modal-lift").trim();
  return lift || null;
}

function canMorph(element: Element | null): element is HTMLElement {
  return element instanceof HTMLElement && element.isConnected && element.getClientRects().length > 0;
}

function canGrowFrom(origin: MorphOrigin | null): origin is MorphOrigin {
  return origin instanceof DOMRect ? origin.width > 0 && origin.height > 0 : canMorph(origin);
}

export function growsFrom(origin: MorphOrigin | null): boolean {
  return !prefersReducedMotion() && canGrowFrom(origin);
}

export function hideTrigger(trigger: Element | null): Animation | null {
  if (!canMorph(trigger) || prefersReducedMotion()) {
    return null;
  }

  return trigger.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: "forwards" });
}

export function morphIn(parts: MorphParts, trigger: MorphOrigin | null): Animation[] {
  const { scrim, shell, panel, footer, veil, bodyVeil } = parts;
  const played: Animation[] = [];

  if (scrim) {
    const shade = getComputedStyle(scrim).backgroundColor;
    played.push(
      scrim.animate(
        [
          { backgroundColor: "transparent", backdropFilter: "blur(0px)" },
          { backgroundColor: shade, backdropFilter: "blur(4px)" },
        ],
        { duration: 220, easing: ENTER },
      ),
    );
  }

  if (prefersReducedMotion() || !canGrowFrom(trigger)) {
    played.push(panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" }));
    return played;
  }

  const paper = getComputedStyle(panel).backgroundColor;
  const look = surfaceOf(trigger, paper);
  const top = bandBottom(parts);
  const lift = liftOf(shell);
  const shape = box(panel);

  played.push(
    panel.animate(
      [
        { ...windowOnto(box(trigger), shape), transformOrigin: "0 0" },
        { ...full(shape), transformOrigin: "0 0" },
      ],
      { duration: 420, easing: SPRING },
    ),
    veil.animate(
      [
        { opacity: 1, ...look },
        { opacity: 0, ...look },
      ],
      { duration: 160, easing: ENTER },
    ),
    bodyVeil.animate(
      [
        { opacity: 1, top },
        { opacity: 1, top, offset: 0.3 },
        { opacity: 0, top },
      ],
      { duration: 360, easing: "ease-out" },
    ),
  );

  if (shell && lift) {
    played.push(
      shell.animate([{ filter: NO_LIFT }, { filter: lift, offset: 0.64 }, { filter: lift }], {
        duration: 420,
        easing: "ease-out",
      }),
    );
  }

  if (footer) {
    played.push(
      footer.animate(
        [
          { opacity: 0, transform: "translateY(4px)" },
          { opacity: 1, transform: "translateY(0px)" },
        ],
        { duration: 200, delay: 240, easing: ENTER, fill: "backwards" },
      ),
    );
  }

  return played;
}

export type Fold = {
  played: Animation[];
  landed: Animation[];
  finished: Promise<void>;
};

function settled(animations: Animation[]): Promise<void> {
  return Promise.all(animations.map((animation) => animation.finished)).then(
    () => undefined,
    () => undefined,
  );
}

export function morphOut(
  parts: MorphParts,
  landing: MorphLanding,
  trigger: Element | null,
  hidden: Animation | null,
  blank: boolean,
): Fold {
  const { scrim, shell, panel, band, veil, bodyVeil } = parts;
  const played: Animation[] = [];
  const landed: Animation[] = [];
  const target = canMorph(landing.target) ? landing.target : null;
  const reduced = prefersReducedMotion();
  const top = bandBottom(parts);

  if (scrim) {
    played.push(
      scrim.animate([{ backgroundColor: "transparent", backdropFilter: "blur(0px)" }], {
        duration: reduced ? 150 : 320,
        easing: "ease-out",
        fill: "forwards",
      }),
    );
  }

  const hiddenInside = Boolean(target && landing.fade && trigger && target.contains(trigger));

  if (hidden && !hiddenInside) {
    hidden.cancel();

    if (canMorph(trigger) && trigger !== target) {
      const delay = reduced || !target ? 0 : 258;
      landed.push(trigger.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, delay, fill: "backwards" }));
    }
  }

  if (reduced || !target) {
    const fade = panel.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 150,
      easing: "ease-out",
      fill: "forwards",
    });
    played.push(fade);

    if (blank) {
      played.push(bodyVeil.animate([{ opacity: 1, top }], { duration: 150, fill: "forwards" }));
    }
    return { played, landed, finished: settled([fade]) };
  }

  const paper = getComputedStyle(panel).backgroundColor;
  const look = surfaceOf(target, paper);
  const lift = liftOf(shell);
  const shape = box(panel);

  const fold = panel.animate(
    [
      { ...full(shape), transformOrigin: "0 0" },
      { ...windowOnto(box(target), shape), transformOrigin: "0 0" },
    ],
    { duration: 320, easing: FOLD, fill: "forwards" },
  );
  played.push(
    fold,
    veil.animate(
      [
        { opacity: 0, ...look },
        { opacity: 0, offset: 0.3, ...look },
        { opacity: 1, offset: 0.68, ...look },
        { opacity: 1, ...look },
      ],
      { duration: 380, fill: "forwards" },
    ),
    bodyVeil.animate(
      [
        { opacity: blank ? 1 : 0, top },
        { opacity: 1, top, offset: 0.35 },
        { opacity: 1, top },
      ],
      { duration: 380, easing: "ease-out", fill: "forwards" },
    ),
  );

  const vanish = [{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }];

  for (const piece of Array.from(band?.children ?? [])) {
    played.push(piece.animate(vanish, { duration: 380, fill: "forwards" }));
  }

  if (band) {
    played.push(
      band.animate([{ opacity: 0, offset: 0.3 }, { opacity: 0 }], {
        duration: 380,
        fill: "forwards",
        pseudoElement: "::before",
      }),
    );
  }

  const leave = [{ opacity: 1 }, { opacity: 1, offset: 0.68 }, { opacity: 0 }];
  const settle = [fold];

  if (shell) {
    const fade = shell.animate(leave, { duration: 380, fill: "forwards" });
    played.push(fade);
    settle.push(fade);

    if (lift) {
      played.push(
        shell.animate([{ filter: lift }, { filter: NO_LIFT }], { duration: 380, easing: "ease-in", fill: "forwards" }),
      );
    }
  }

  if (landing.fade) {
    target.animate(leave, { duration: 380, fill: "forwards" });
  } else {
    landed.push(
      target.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 122,
        delay: 258,
        easing: "ease-out",
        fill: "backwards",
      }),
    );
  }

  return { played, landed, finished: settled(settle) };
}
