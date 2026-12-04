// Toca um arquivo de música em loop: public/musica.mp3
const VOLUME = 0.5; // de 0 (mudo) a 1 (máximo)

class FileMusicEngine {
  private audio: HTMLAudioElement | null = null;
  private muted = false;
  private timer: ReturnType<typeof setInterval> | null = null;

  get isRunning() {
    return !!this.audio && !this.audio.paused && !this.muted;
  }

  /** Precisa ser chamado dentro de um clique/toque/tecla da pessoa. */
  async start(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    if (!this.audio) {
      this.audio = new Audio("/musica.mp3");
      this.audio.loop = true;
      this.audio.volume = 0;
    }
    try {
      await this.audio.play();
    } catch {
      return false;
    }
    this.muted = false;
    this.fadeTo(VOLUME, 3000);
    return true;
  }

  setMuted(m: boolean) {
    this.muted = m;
    const a = this.audio;
    if (!a) return;
    if (m) {
      this.fadeTo(0, 500, () => a.pause());
    } else {
      void a.play().then(() => this.fadeTo(VOLUME, 1500)).catch(() => undefined);
    }
  }

  /** Pausa quando a aba some e volta quando a pessoa retorna. */
  setHidden(hidden: boolean) {
    const a = this.audio;
    if (!a || this.muted) return;
    if (hidden) a.pause();
    else void a.play().catch(() => undefined);
  }

  private fadeTo(target: number, ms: number, done?: () => void) {
    const a = this.audio;
    if (!a) return;
    if (this.timer) clearInterval(this.timer);
    const step = (target - a.volume) / (ms / 50);
    this.timer = setInterval(() => {
      const next = a.volume + step;
      const reached = step >= 0 ? next >= target : next <= target;
      a.volume = Math.min(1, Math.max(0, reached ? target : next));
      if (reached) {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        done?.();
      }
    }, 50);
  }
}

export const magicMusic = new FileMusicEngine();