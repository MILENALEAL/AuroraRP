import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { magicMusic } from "@/lib/magic-music";

const KEY = "armada:music";
const GESTURES = ["pointerdown", "pointerup", "keydown", "touchend", "click"] as const;

// Toca sozinha assim que a pessoa interagir com a página (regra dos navegadores:
// áudio só começa depois de um clique/toque/tecla). Fica tocando até ela silenciar.
export function MagicMusic({ compact = false }: { compact?: boolean }) {
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const mutedRef = useRef(false);

  useEffect(() => {
    let saved = false;
    try {
      saved = localStorage.getItem(KEY) === "off";
    } catch {
      /* modo privado: ignora */
    }
    mutedRef.current = saved;
    setMuted(saved);
    setReady(true);
  }, []);

  const tryStart = useCallback(async () => {
    if (mutedRef.current) return false;
    const ok = await magicMusic.start();
    if (ok) setPlaying(true);
    return ok;
  }, []);

  // primeiro gesto → começa a tocar
  useEffect(() => {
    if (!ready || muted || playing) return;
    const onGesture = () => {
      void tryStart().then((ok) => {
        if (ok) GESTURES.forEach((g) => window.removeEventListener(g, onGesture, true));
      });
    };
    GESTURES.forEach((g) => window.addEventListener(g, onGesture, true));
    return () => GESTURES.forEach((g) => window.removeEventListener(g, onGesture, true));
  }, [ready, muted, playing, tryStart]);

  useEffect(() => {
    const onVis = () => magicMusic.setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  async function toggle() {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    try {
      localStorage.setItem(KEY, next ? "off" : "on");
    } catch {
      /* ignora */
    }
    if (next) {
      magicMusic.setMuted(true);
      setPlaying(false);
    } else if (await magicMusic.start()) {
      setPlaying(true);
    }
  }

  const waiting = ready && !muted && !playing;

  return (
    <div
      className={compact ? "portal-music" : "fixed bottom-4 left-4 z-[40] flex items-center gap-3"}
    >
      <button
        type="button"
        onClick={toggle}
        aria-pressed={!muted}
        aria-label={muted ? "Ativar música" : "Silenciar música"}
        title={muted ? "Ativar música" : "Silenciar música"}
        className={`sparkle group relative grid h-12 w-12 place-items-center rounded-full border border-gold/60 bg-background/70 text-gold backdrop-blur-md ${waiting ? "music-pulse" : ""}`}
      >
        {muted ? (
          <VolumeX className="h-5 w-5" strokeWidth={1.5} />
        ) : (
          <Volume2 className="h-5 w-5" strokeWidth={1.5} />
        )}
        {playing && !muted && (
          <span
            aria-hidden
            className="absolute -right-1 -top-1 flex h-4 items-end gap-[2px] rounded-full bg-background/90 px-1 py-[3px]"
          >
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="eq-bar block w-[2px] rounded-full bg-gold"
                style={{ animationDelay: `${i * 0.18}s` }}
              />
            ))}
          </span>
        )}
      </button>
      {waiting && !compact && (
        <span className="tab-in pointer-events-none hidden rounded-full border border-gold/30 bg-background/70 px-3 py-1.5 text-xs text-gold/90 backdrop-blur-md sm:block">
          Toque em qualquer lugar para ouvir a magia ✦
        </span>
      )}
    </div>
  );
}
