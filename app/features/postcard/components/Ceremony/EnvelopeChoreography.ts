import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

export type EnvelopeParts = {
  backdrop: HTMLElement;
  stage: HTMLElement;
  back: HTMLElement;
  front: HTMLElement;
  flap: HTMLElement;
  seal: HTMLElement;
  card: HTMLElement;
  postmark: SVGSVGElement;
  caption: HTMLElement;
};

const STAGE_WIDTH = 444;
const CARD_WIDTH = 300;
const BURST_DELAY = 420;
const FLY_IN = "cubic-bezier(0.2, 1.25, 0.35, 1)";
const SETTLE = "cubic-bezier(0.3, 1.35, 0.4, 1)";
const FLY_OUT = "cubic-bezier(0.45, 0, 0.25, 1)";

class CeremonyStopped extends Error {}

function cardTransform(x: number, y: number, rotate: number, scale: number, turn: number): string {
  return `translate(${x}px, ${y}px) rotate(${rotate}deg) scale(${scale}) rotateY(${turn}deg)`;
}

function cssProperty(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function quietly(animation: Promise<void>): Promise<void> {
  return animation.catch(() => undefined);
}

export class EnvelopeChoreography {
  private stopped = false;

  constructor(
    private readonly parts: EnvelopeParts,
    private readonly scale: () => number,
  ) {}

  stop() {
    this.stopped = true;
  }

  async reveal(first: boolean, origin: HTMLElement | null, onBurst: () => void): Promise<boolean> {
    this.reset(first);

    try {
      if (prefersReducedMotion()) {
        await this.fadeIn(first);
      } else {
        await this.open(first, origin, onBurst);
      }
      return !this.stopped;
    } catch {
      return false;
    }
  }

  async collect(last: boolean, slot: HTMLElement | null): Promise<boolean> {
    const { backdrop, card, caption } = this.parts;

    try {
      if (prefersReducedMotion()) {
        await Promise.all([
          last ? this.play(backdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 }) : Promise.resolve(),
          this.play(card, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 }),
          this.play(caption, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 }),
        ]);
        return !this.stopped;
      }

      quietly(this.play(caption, [{ opacity: 1 }, { opacity: 0 }], { duration: 160 }));
      if (last) {
        quietly(this.play(backdrop, [{ opacity: 1 }, { opacity: 0 }], { duration: 620, easing: "ease-in" }));
      }

      const target = last && slot?.isConnected ? slot : null;
      if (target === null) {
        await this.play(
          card,
          [
            { transform: cardTransform(0, 0, 0, 1, 180), opacity: 1 },
            { transform: cardTransform(0, -60, -4, 0.7, 180), opacity: 0 },
          ],
          { duration: 420, easing: FLY_OUT },
        );
        return !this.stopped;
      }

      const [x, y] = this.offsetTo(target);
      const size = target.offsetWidth / CARD_WIDTH;
      await this.play(
        card,
        [
          { transform: cardTransform(0, 0, 0, 1, 180) },
          { transform: cardTransform(x * 0.5, y * 0.5 - 60, -4, 0.8, 180), offset: 0.45 },
          { transform: cardTransform(x, y, 4, size, 180) },
        ],
        { duration: 720, easing: FLY_OUT },
      );
      return !this.stopped;
    } catch {
      return false;
    }
  }

  private reset(first: boolean) {
    for (const element of Object.values(this.parts)) {
      for (const animation of element.getAnimations()) {
        animation.cancel();
      }
      element.removeAttribute("style");
    }

    this.parts.flap.style.zIndex = "4";
    if (!first) {
      this.parts.backdrop.style.opacity = "1";
    }
  }

  private async fadeIn(first: boolean) {
    const { backdrop, back, front, flap, seal, card, caption } = this.parts;

    for (const element of [back, front, flap, seal]) {
      element.style.opacity = "0";
    }
    card.style.transform = cardTransform(0, 0, 0, 1, 180);

    await Promise.all([
      first ? this.play(backdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }) : Promise.resolve(),
      this.play(card, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }),
      this.play(caption, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }),
    ]);
  }

  private async open(first: boolean, origin: HTMLElement | null, onBurst: () => void) {
    const { backdrop, stage, back, front, flap, seal, card, postmark, caption } = this.parts;

    if (first) {
      quietly(this.play(backdrop, [{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "ease-out" }));
    }

    const source = first && origin?.isConnected ? origin : null;
    if (source === null) {
      await this.play(
        stage,
        [
          { transform: "translateY(40px) scale(0.6)", opacity: 0 },
          { transform: "translateY(0px) scale(1)", opacity: 1 },
        ],
        { duration: 520, easing: FLY_IN },
      );
    } else {
      const [x, y] = this.offsetTo(source);
      await this.play(
        stage,
        [
          { transform: `translate(${x}px, ${y}px) rotate(-6deg) scale(${source.offsetWidth / STAGE_WIDTH})` },
          { transform: "translate(0px, 0px) rotate(0deg) scale(1)" },
        ],
        { duration: 680, easing: FLY_IN },
      );
    }

    await this.pause(120);
    await this.play(
      seal,
      [
        { transform: "scale(1) rotate(0deg)", opacity: 1 },
        { transform: "scale(1.28) rotate(0deg)", opacity: 1, offset: 0.35 },
        { transform: "translateY(-90px) scale(0.5) rotate(-50deg)", opacity: 0 },
      ],
      { duration: 380, easing: "cubic-bezier(0.3, 0.6, 0.4, 1)" },
    );
    await this.play(flap, [{ transform: "rotateX(0deg)" }, { transform: "rotateX(90deg)" }], {
      duration: 190,
      easing: "cubic-bezier(0.5, 0, 0.9, 0.6)",
    });
    flap.style.zIndex = "1";
    await this.play(flap, [{ transform: "rotateX(90deg)" }, { transform: "rotateX(180deg)" }], {
      duration: 300,
      easing: "cubic-bezier(0.2, 1.5, 0.4, 1)",
    });

    const slide = this.play(
      card,
      [{ transform: cardTransform(0, 14, -90, 0.86, 0) }, { transform: cardTransform(0, -240, -90, 0.86, 0) }],
      { duration: 560, easing: "cubic-bezier(0.25, 1.25, 0.4, 1)" },
    );
    await this.pause(200);
    for (const [element, turned] of [
      [back, ""],
      [front, ""],
      [flap, " rotateX(180deg)"],
    ] as const) {
      quietly(
        this.play(
          element,
          [
            { transform: `translateY(0px) rotate(0deg)${turned}`, opacity: 1 },
            { transform: `translateY(440px) rotate(8deg)${turned}`, opacity: 0 },
          ],
          { duration: 640, easing: "cubic-bezier(0.5, 0, 0.8, 0.4)" },
        ),
      );
    }
    await slide;
    await this.play(
      card,
      [{ transform: cardTransform(0, -240, -90, 0.86, 0) }, { transform: cardTransform(0, 0, 0, 1, 0) }],
      { duration: 720, easing: SETTLE },
    );

    await this.pause(140);
    await this.play(
      postmark,
      [
        { opacity: 0, transform: "scale(2.8) rotate(-34deg)" },
        { opacity: 1, transform: "scale(1) rotate(-14deg)" },
      ],
      { duration: 230, easing: "cubic-bezier(0.55, 0, 0.9, 0.45)" },
    );
    await this.play(
      card,
      [
        { transform: cardTransform(0, 0, 0, 1, 0) },
        { transform: cardTransform(-6, 4, -0.6, 0.982, 0) },
        { transform: cardTransform(5, -3, 0.4, 1, 0) },
        { transform: cardTransform(-2, 1, 0, 1, 0) },
        { transform: cardTransform(0, 0, 0, 1, 0) },
      ],
      { duration: 280, easing: "linear" },
    );

    await this.pause(420);
    window.setTimeout(() => {
      if (!this.stopped) {
        onBurst();
      }
    }, BURST_DELAY);
    await this.play(
      card,
      [
        { transform: cardTransform(0, 0, 0, 1, 0) },
        { transform: cardTransform(0, -18, 0, 1.16, 90), offset: 0.5 },
        { transform: cardTransform(0, 0, 0, 1, 180) },
      ],
      { duration: 1000, easing: "cubic-bezier(0.35, 0.9, 0.3, 1)" },
    );
    await this.play(
      caption,
      [
        { opacity: 0, transform: "translateY(12px)" },
        { opacity: 1, transform: "translateY(0px)" },
      ],
      { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  }

  private offsetTo(target: HTMLElement): [number, number] {
    const scale = this.scale();
    const from = this.parts.stage.getBoundingClientRect();
    const to = target.getBoundingClientRect();

    return [
      (to.left + to.width / 2 - (from.left + from.width / 2)) / scale,
      (to.top + to.height / 2 - (from.top + from.height / 2)) / scale,
    ];
  }

  private async play(element: HTMLElement | SVGElement, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
    if (this.stopped) {
      throw new CeremonyStopped();
    }

    const animation = element.animate(keyframes, { fill: "forwards", ...options });
    await animation.finished;

    if (this.stopped) {
      throw new CeremonyStopped();
    }

    const last = keyframes[keyframes.length - 1] ?? {};
    for (const [property, value] of Object.entries(last)) {
      if (property !== "offset" && property !== "easing" && (typeof value === "string" || typeof value === "number")) {
        element.style.setProperty(cssProperty(property), String(value));
      }
    }
    animation.cancel();
  }

  private async pause(milliseconds: number) {
    await new Promise((resolve) => window.setTimeout(resolve, milliseconds));

    if (this.stopped) {
      throw new CeremonyStopped();
    }
  }
}
