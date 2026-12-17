/** In a frame of the sandbox: tells the page around it about errors, which would otherwise only be in the console. */
export function reportErrors(): void {
  if (window.parent === window) return;
  const tell = (text: string) => window.parent.postMessage({ sandboxError: text.slice(0, 300) }, location.origin);
  addEventListener("error", (e) => {
    if (e instanceof ErrorEvent) tell(e.message);
  });
  addEventListener("unhandledrejection", (e) => tell(String((e.reason as Error)?.message ?? e.reason)));
  const was = console.error;
  console.error = (...args: unknown[]) => {
    tell(args.map(String).join(" "));
    was(...args);
  };
}
