'use dom';

import { useEffect, useRef, useState } from 'react';

import { colors } from '@/theme/tokens';
import type { RoomThing } from '@/types/character';

import { BRAND } from './engine/opening';
import { createWorld, type World, type WorldProps } from './engine/world';

interface Props extends WorldProps {
  /** play the first-launch opening once the room is built */
  opening?: boolean;
  onOpened: () => Promise<void>;
  onReady: () => Promise<void>;
  onTapNibo: () => Promise<void>;
  onTapThing: (thing: RoomThing) => Promise<void>;
  onPicked: () => Promise<void>;
  onError: (message: string) => Promise<void>;
  onPreview: () => Promise<void>;
  dom?: import('expo/dom').DOMProps;
}

// The 3D room. It runs in a web view (Expo DOM component) so Three.js and Theatre.js behave as on the web.
export default function RoomView({ onReady, onTapNibo, onTapThing, onPicked, onError, onPreview, onOpened, opening, dom: _dom, ...props }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const zzz = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const brand = useRef<HTMLDivElement>(null);
  const [first] = useState(!!opening); // decided once, when the room is built
  const latest = useRef({ props, onReady, onTapNibo, onTapThing, onPicked, onError, onPreview, onOpened });

  // keep the newest props for the async loader, and pass every change to the scene
  useEffect(() => {
    latest.current = { props, onReady, onTapNibo, onTapThing, onPicked, onError, onPreview, onOpened };
    world.current?.update(props);
  });

  useEffect(() => {
    let gone = false;
    createWorld(canvas.current!, {
      onTapNibo: () => { void latest.current.onTapNibo(); },
      onTapThing: (thing) => { void latest.current.onTapThing(thing); },
      onPreview: () => { void latest.current.onPreview(); },
      onPicked: () => { void latest.current.onPicked(); },
      zzz: zzz.current!,
      opening: first ? { cover: cover.current!, brand: brand.current!, onDone: () => { void latest.current.onOpened(); } } : undefined,
    })
      .then((created) => {
        if (gone) return created.dispose();
        world.current = created;
        created.update(latest.current.props);
        void latest.current.onReady();
      })
      .catch((e: unknown) => { void latest.current.onError(e instanceof Error ? e.message : String(e)); });
    return () => { gone = true; world.current?.dispose(); world.current = null; };
  }, [first]);

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#141012' }}>
      <canvas ref={canvas} style={{ width: '100%', height: '100%', display: 'block' }} />
      <style>{`
        .zzz { position: absolute; pointer-events: none; display: none; font: 700 28px system-ui, sans-serif; color: #f4f1ea; }
        .zzz span { position: absolute; left: 0; bottom: 0; opacity: 0; animation: zzz 3s ease-out infinite; text-shadow: 0 1px 6px rgba(0,0,0,.6); }
        .zzz span:nth-child(2) { animation-delay: 1s; }
        .zzz span:nth-child(3) { animation-delay: 2s; }
        @keyframes zzz { 0% { opacity: 0; transform: translate(0, 0) scale(.6); } 20% { opacity: 1; } 100% { opacity: 0; transform: translate(34px, -62px) scale(1.35); } }
        @media (prefers-reduced-motion: reduce) { .zzz span { animation: none; opacity: 1; } .zzz span:nth-child(n+2) { display: none; } }
      `}</style>
      {first && (
        <>
          <div ref={cover} aria-hidden="true" style={{ position: 'absolute', inset: 0, background: colors.night, pointerEvents: 'none' }} />
          <div ref={brand} style={{ position: 'absolute', left: 24, right: 24, top: '74%', textAlign: 'center', opacity: 0, pointerEvents: 'none', color: colors.ink, textShadow: '0 2px 12px rgba(0,0,0,.8)', fontFamily: 'system-ui, sans-serif' }}>
            <div style={{ fontSize: 44, fontWeight: 700, letterSpacing: 10, paddingLeft: 10 }}>{BRAND.logo}</div>
            <div style={{ fontSize: 15, color: colors.soft, marginTop: 6 }}>{BRAND.tagline}</div>
          </div>
        </>
      )}
      <div ref={zzz} className="zzz" aria-hidden="true"><span>z</span><span>z</span><span>Z</span></div>
    </div>
  );
}
