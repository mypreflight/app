import { type ReactNode, useEffect, useRef } from "react";

type Props = {
  /** How much of the map's foot the window takes, so the map frames its route in what is left; 0 once it is gone. */
  onCover: (height: number) => void;
  children: ReactNode;
};

/** A window over the foot of the map, above its controls. */
export function FloatingWindow({ onCover, children }: Props) {
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (frame.current === null) return;

    const observer = new ResizeObserver(([{ target }]) => onCover(target.clientHeight));
    observer.observe(frame.current);

    return () => {
      observer.disconnect();
      onCover(0);
    };
  }, [onCover]);

  return (
    <div
      ref={frame}
      className="absolute inset-x-3 bottom-17 z-20 rounded-3xl shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-200 motion-reduce:animate-none [&>section]:rounded-3xl [&>section]:px-4 [&>section]:pt-3.5"
    >
      {children}
    </div>
  );
}
