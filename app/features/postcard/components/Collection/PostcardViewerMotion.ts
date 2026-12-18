import { MORPH_FOLD, MORPH_SPRING } from "~/shared/lib/morphDialog";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

const ENTER = "cubic-bezier(0.16, 1, 0.3, 1)";
const GROW_MS = 420;
const FOLD_MS = 320;
const FADE_MS = 160;
const SLIDE_MS = 220;
const SLIDE_PX = 48;
const CAPTION_DELAY_MS = 220;
const LANDING_FADE_MS = 100;
const VISIBLE_SHARE = 0.5;
const UNMARKED = ["id", "role", "for", "name", "aria-labelledby"];

type Placement = {
  x: number;
  y: number;
  width: number;
  turn: number;
};

function placementOf(element: HTMLElement): Placement {
  const rect = element.getBoundingClientRect();
  let turn = 0;
  let size = 1;

  for (let current: Element | null = element; current !== null; current = current.parentElement) {
    const { rotate, scale } = getComputedStyle(current);
    turn += rotate === "none" ? 0 : Number.parseFloat(rotate) || 0;
    size *= scale === "none" ? 1 : Number.parseFloat(scale) || 1;
  }

  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    width: element.offsetWidth * size,
    turn,
  };
}

function transformOnto(card: HTMLElement, place: Placement): string {
  const rect = card.getBoundingClientRect();
  const dx = place.x - (rect.left + rect.width / 2);
  const dy = place.y - (rect.top + rect.height / 2);
  const scale = place.width / (card.offsetWidth || rect.width);

  return `translate(${dx}px, ${dy}px) rotate(${place.turn}deg) scale(${scale})`;
}

function inView(element: HTMLElement): boolean {
  const rect = element.getBoundingClientRect();

  if (rect.width === 0 || rect.height === 0) {
    return false;
  }

  let left = Math.max(rect.left, 0);
  let top = Math.max(rect.top, 0);
  let right = Math.min(rect.right, window.innerWidth);
  let bottom = Math.min(rect.bottom, window.innerHeight);

  for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(parent);

    if (overflowX === "visible" && overflowY === "visible") {
      continue;
    }

    const clip = parent.getBoundingClientRect();
    left = Math.max(left, clip.left);
    top = Math.max(top, clip.top);
    right = Math.min(right, clip.right);
    bottom = Math.min(bottom, clip.bottom);
  }

  const seen = Math.max(0, right - left) * Math.max(0, bottom - top);

  return seen >= rect.width * rect.height * VISIBLE_SHARE;
}

function copyOf(card: HTMLElement): HTMLElement {
  const rect = card.getBoundingClientRect();
  const copy = card.cloneNode(true) as HTMLElement;

  for (const marked of [copy, ...copy.querySelectorAll("*")]) {
    for (const attribute of UNMARKED) {
      marked.removeAttribute(attribute);
    }
  }

  Object.assign(copy.style, {
    position: "fixed",
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: "0",
  });

  return copy;
}

export function revealAround(scrim: HTMLElement, caption: HTMLElement): Animation[] {
  const calm = prefersReducedMotion();

  return [
    scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? FADE_MS : 260, easing: "ease-out" }),
    caption.animate(
      [
        { opacity: 0, transform: calm ? "none" : "translateY(10px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 240, delay: calm ? 0 : CAPTION_DELAY_MS, easing: ENTER, fill: "backwards" },
    ),
  ];
}

export function growFrom(card: HTMLElement, origin: HTMLElement | null): Animation {
  if (origin === null || prefersReducedMotion()) {
    return card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: "ease-out" });
  }

  return card.animate([{ transform: transformOnto(card, placementOf(origin)) }, { transform: "none" }], {
    duration: GROW_MS,
    easing: MORPH_SPRING,
  });
}

export function slideIn(card: HTMLElement, step: number): void {
  const shift = prefersReducedMotion() ? 0 : Math.sign(step) * SLIDE_PX;

  card.animate(
    [
      { opacity: 0, transform: `translateX(${shift}px)` },
      { opacity: 1, transform: "none" },
    ],
    { duration: SLIDE_MS, easing: ENTER },
  );
}

export function foldAway(card: HTMLElement, scrim: HTMLElement, target: HTMLElement | null): void {
  const landing = target !== null && !prefersReducedMotion() && inView(target) ? target : null;
  const layer = document.createElement("div");
  const veil = scrim.cloneNode(false) as HTMLElement;
  const ghost = copyOf(card);

  layer.className = "postcard-viewer-ghost";
  layer.setAttribute("aria-hidden", "true");
  layer.inert = true;
  layer.append(veil, ghost);
  document.body.append(layer);

  const played = [
    veil.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: landing === null ? FADE_MS : FOLD_MS,
      easing: "ease-in",
      fill: "forwards",
    }),
  ];

  if (landing === null) {
    played.push(ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, fill: "forwards" }));
  } else {
    played.push(
      ghost.animate(
        [
          { transform: "none", opacity: 1 },
          { opacity: 1, offset: 0.7 },
          { transform: transformOnto(ghost, placementOf(landing)), opacity: 0 },
        ],
        { duration: FOLD_MS, easing: MORPH_FOLD, fill: "forwards" },
      ),
    );
    landing.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: LANDING_FADE_MS,
      delay: FOLD_MS - LANDING_FADE_MS,
      easing: "ease-out",
      fill: "backwards",
    });

    const flip = ghost.querySelector<HTMLElement>(".postcard-viewer__flip");

    if (flip !== null && ghost.dataset.turned === "true") {
      flip.style.transition = "none";
      ghost.dataset.turned = "false";
      flip.animate([{ transform: "rotateY(180deg)" }, { transform: "rotateY(0deg)" }], {
        duration: FOLD_MS,
        easing: MORPH_FOLD,
      });
    }
  }

  Promise.allSettled(played.map((animation) => animation.finished)).then(() => layer.remove());
}
