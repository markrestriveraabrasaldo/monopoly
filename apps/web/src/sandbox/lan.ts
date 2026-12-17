/** The address a TV or phone on the same Wi-Fi can open, when this page itself was opened as "localhost". */
export async function lanName(): Promise<string | null> {
  if (location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return null;
  try {
    const { lan } = (await (await fetch("/api/health")).json()) as { lan?: string };
    return lan ? `http://${lan}:${location.port}` : null;
  } catch {
    return null;
  }
}
