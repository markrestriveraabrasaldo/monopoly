import { DurableObject } from "cloudflare:workers";

export const FAILURE_LIMIT = 10;
export const FAILURE_WINDOW_MS = 10 * 60 * 1000;

/**
 * Counts failed join attempts for one client (keyed by a hash of its address).
 * After FAILURE_LIMIT failures in FAILURE_WINDOW_MS the client is cooled off.
 */
export class LimiterObject extends DurableObject<Env> {
  private load(now: number): number[] {
    const list = (this.ctx.storage.kv.get<number[]>("failures") ?? []).filter((t) => now - t < FAILURE_WINDOW_MS);
    return list;
  }

  async blocked(now = Date.now()): Promise<boolean> {
    return this.load(now).length >= FAILURE_LIMIT;
  }

  async fail(now = Date.now()): Promise<boolean> {
    const list = this.load(now);
    list.push(now);
    this.ctx.storage.kv.put("failures", list.slice(-FAILURE_LIMIT * 2));
    if (list.length === 1) await this.ctx.storage.setAlarm(now + FAILURE_WINDOW_MS);
    return list.length >= FAILURE_LIMIT;
  }

  async alarm(): Promise<void> {
    this.ctx.storage.kv.delete("failures");
  }
}
