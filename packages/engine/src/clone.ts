/** Game state is plain JSON, so a JSON round trip is a safe deep copy in every runtime. */
export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
