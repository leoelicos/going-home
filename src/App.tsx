import { useCallback, useEffect, useRef, useState } from "react";
import { Sfx } from "./game/audio";
import { INITIAL_STATE, ITEM_ORDER, type GameState, type ItemKind } from "./game/constants";
import { Game } from "./game/engine";
import { AgainIcon, ItemIcon, PlayIcon, SoundIcon, TitleArt } from "./icons";

const sfx = new Sfx();
const MUTE_KEY = "going-home:muted";

const ITEM_LABEL: Record<ItemKind, string> = {
  eyes: "Add eyes and a smile",
  nose: "Add a carrot nose",
  hat: "Add a top hat",
  scarf: "Add a scarf",
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [state, setState] = useState<GameState>(INITIAL_STATE);
  const [status, setStatus] = useState("");
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    sfx.setMuted(muted);
    try {
      localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    } catch {
      /* storage can be unavailable; that's fine */
    }
  }, [muted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const game = new Game(canvas, { onState: setState, onAnnounce: setStatus }, sfx);
    gameRef.current = game;
    return () => {
      game.destroy();
      gameRef.current = null;
    };
  }, []);

  const phase = state.phase;
  const playBtn = useRef<HTMLButtonElement>(null);
  const againBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (phase === "title") playBtn.current?.focus({ preventScroll: true });
    if (phase === "done") againBtn.current?.focus({ preventScroll: true });
  }, [phase]);

  const play = useCallback(() => {
    gameRef.current?.start();
    canvasRef.current?.focus({ preventScroll: true });
  }, []);

  const again = useCallback(() => {
    gameRef.current?.restart();
    canvasRef.current?.focus({ preventScroll: true });
  }, []);

  const nextItem = ITEM_ORDER.find((k) => !state.items.includes(k));
  const showTray = phase === "decorate";

  return (
    <main className="app" data-phase={phase}>
      <canvas
        ref={canvasRef}
        className="stage"
        tabIndex={0}
        role="img"
        aria-label="Going Home. A snowy game. A man walks home, builds a snowman, and Santa Claus arrives. Press and hold or tap the picture to play. On a keyboard, press space or the arrow keys."
      />

      <button
        type="button"
        className="mute"
        aria-label={muted ? "Sound is off. Turn sound on" : "Sound is on. Turn sound off"}
        aria-pressed={muted}
        onClick={() => {
          sfx.unlock();
          setMuted((m) => !m);
        }}
      >
        <SoundIcon muted={muted} />
      </button>

      {phase === "title" && (
        <div className="title">
          <div className="title-card">
            <TitleArt />
            <h1>Going Home</h1>
            <button ref={playBtn} type="button" className="big play" onClick={play} aria-label="Play">
              <PlayIcon />
              <span>Play</span>
            </button>
          </div>
        </div>
      )}

      {showTray && (
        <div className="tray" role="group" aria-label="Dress up the snowman">
          {ITEM_ORDER.map((k) => {
            const done = state.items.includes(k);
            return (
              <button
                key={k}
                type="button"
                className={`item${done ? " done" : ""}${k === nextItem ? " next" : ""}`}
                aria-label={ITEM_LABEL[k]}
                disabled={done}
                onClick={() => gameRef.current?.addItem(k)}
              >
                <ItemIcon kind={k} />
                {done && <span className="tick" aria-hidden="true">★</span>}
              </button>
            );
          })}
        </div>
      )}

      {phase === "done" && (
        <div className="again-wrap">
          <button ref={againBtn} type="button" className="big again" onClick={again} aria-label="Play again">
            <AgainIcon />
            <span>Again!</span>
          </button>
        </div>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>
    </main>
  );
}
