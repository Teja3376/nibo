'use dom';

import { useEffect, useRef } from 'react';

import { colors } from '@/theme/tokens';

import { createGame, type Game, type Result } from './engine/game';
import type { GameEvent } from './engine/sound';

interface Props {
  /** a new number starts a new run without loading the models again */
  run: number;
  paused: boolean;
  sound: boolean;
  onEvent: (event: GameEvent) => Promise<void>;
  onReady: () => Promise<void>;
  onOver: (result: Result) => Promise<void>;
  onError: (message: string) => Promise<void>;
  dom?: import('expo/dom').DOMProps;
}

export default function GameView({ run, paused, sound, onReady, onOver, onEvent, onError }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hud = useRef<HTMLDivElement>(null);
  const game = useRef<Game | null>(null);
  const latest = useRef({ paused, sound, onReady, onOver, onEvent, onError });

  useEffect(() => {
    latest.current = { paused, sound, onReady, onOver, onEvent, onError };
    game.current?.setPaused(paused);
    game.current?.setSound(sound);
  });

  useEffect(() => {
    game.current?.restart();
  }, [run]);

  useEffect(() => {
    let gone = false;
    createGame(canvas.current!, hud.current!, (result) => { void latest.current.onOver(result); }, (event) => { void latest.current.onEvent(event); })
      .then((created) => {
        if (gone) return created.dispose();
        game.current = created;
        created.setPaused(latest.current.paused);
        created.setSound(latest.current.sound);
        void latest.current.onReady();
      })
      .catch((e: unknown) => { void latest.current.onError(e instanceof Error ? e.message : String(e)); });
    return () => { gone = true; game.current?.dispose(); game.current = null; };
  }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, background: colors.night }}>
      <canvas ref={canvas} aria-label="Space game. Drag, or use the arrow keys, to avoid the asteroids. Fly into stars, shields and lasers to collect them." style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }} />
      <div ref={hud} aria-label="Score" style={{ position: 'absolute', top: 56, left: 0, right: 0, textAlign: 'center', pointerEvents: 'none', whiteSpace: 'pre', font: '700 28px system-ui, sans-serif', color: colors.ink }} />
    </div>
  );
}
