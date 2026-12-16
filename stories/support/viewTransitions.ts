export function withoutViewTransitions(): () => void {
  const startViewTransition = Object.getOwnPropertyDescriptor(Document.prototype, "startViewTransition");

  if (startViewTransition === undefined) {
    return () => {};
  }

  Reflect.deleteProperty(Document.prototype, "startViewTransition");

  return () => {
    Object.defineProperty(Document.prototype, "startViewTransition", startViewTransition);
  };
}
