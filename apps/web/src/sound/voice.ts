import type { VoiceEl } from "../tutorial/narrator";
import { sharedAudio, type AudioLike } from "./audio";
import { voiceOut } from "./volume";

/** How long to wait for the browser to allow sound before saying it is blocked. */
const ALLOW_MS = 400;

type VoiceAudio = AudioLike & Pick<AudioContext, "decodeAudioData">;

/**
 * One spoken line through the same audio as the music and the effects. TVs often play only one audio element at
 * a time and drop what is left of a line when the next element starts; here the last words always play out.
 */
export class BufferVoice implements VoiceEl {
  src = "";
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onplaying: (() => void) | null = null;
  currentTime = 0;
  private buffer: AudioBuffer | null = null;
  private node: AudioBufferSourceNode | null = null;
  private startedAt = 0;
  /** Goes up on every play and pause, so a load that finishes after a pause stays silent. */
  private turn = 0;

  constructor(private ctx: VoiceAudio) {}

  async play(): Promise<void> {
    const turn = ++this.turn;
    const loading = this.buffer ? null : this.load();
    // Handled below; this only keeps a failed load from being reported twice when sound is blocked first.
    loading?.catch(() => {});
    if (this.ctx.state !== "running") {
      // Without a tap, resume() never settles.
      await Promise.race([this.ctx.resume().catch(() => {}), new Promise((done) => setTimeout(done, ALLOW_MS))]);
      if ((this.ctx.state as AudioContextState) !== "running") throw Object.assign(new Error("Sound is blocked"), { name: "NotAllowedError" });
    }
    if (loading) this.buffer = await loading;
    if (turn !== this.turn) return;
    const node = this.ctx.createBufferSource();
    node.buffer = this.buffer;
    node.connect(voiceOut(this.ctx));
    node.onended = () => {
      if (this.node !== node) return;
      this.node = null;
      this.onended?.();
    };
    this.node = node;
    this.startedAt = this.ctx.currentTime - this.currentTime;
    node.start(0, this.currentTime);
    this.onplaying?.();
  }

  pause(): void {
    this.turn++;
    const node = this.node;
    if (!node) return;
    this.node = null;
    this.currentTime = this.ctx.currentTime - this.startedAt;
    node.stop();
    node.disconnect();
  }

  private async load(): Promise<AudioBuffer> {
    const res = await fetch(this.src);
    if (!res.ok) throw new Error(`Voice file: ${res.status}`);
    return this.ctx.decodeAudioData(await res.arrayBuffer());
  }
}

/**
 * The voice for the shared screen; a plain audio element where the browser has no Web Audio. Phones keep the
 * plain element, because an iPhone on silent mutes Web Audio.
 */
export function makeVoice(): VoiceEl {
  const ctx = sharedAudio();
  return ctx?.decodeAudioData ? new BufferVoice(ctx as VoiceAudio) : (new Audio() as unknown as VoiceEl);
}
