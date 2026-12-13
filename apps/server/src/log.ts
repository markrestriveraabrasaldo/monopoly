/**
 * Structured logging. Only a non-secret room id, an event name and reason codes
 * are ever written: never nicknames, join codes, board or seat secrets, or IPs.
 */
export type LogFields = { room?: string; event: string; reason?: string; count?: number };

export function logWarn(fields: LogFields): void {
  console.warn(JSON.stringify(fields));
}

export function logError(fields: LogFields, err?: unknown): void {
  const name = err instanceof Error ? err.name : undefined;
  console.error(JSON.stringify({ ...fields, error: name }));
}
