'use client';
// React wrapper for daylight-globe.js. The page renders with a CSS fallback first; the globe's code (about 4 kB gzipped)
// and its coastline data (about 15 kB gzipped, served from /globe/land.json) load only once the browser is idle,
// so neither delays the first paint or the main content.
import { useEffect, useRef } from 'react';

type Marker = { lon: number; lat: number; open?: boolean | (() => boolean) };

export default function DaylightGlobe({ markers, colors, className = 'daylight-globe' }: {
  markers?: Marker[]; colors?: Partial<Record<'night' | 'dawn' | 'day' | 'on' | 'off', string>>; className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let globe: { destroy(): void } | null = null, cancelled = false;
    const start = async () => {
      const [{ mountDaylightGlobe }, land] = await Promise.all([
        import('./daylight-globe.js'),
        fetch('/globe/land.json', { cache: 'force-cache' }).then((r) => r.json()),
      ]);
      if (!cancelled && canvas.current) {
        try { globe = mountDaylightGlobe(canvas.current, { land, markers, colors }); } catch { globe = null; }
      }
    };
    const idle = (window as any).requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300));
    const handle = idle(() => { start().catch(() => {}); });
    return () => { cancelled = true; (window as any).cancelIdleCallback?.(handle); globe?.destroy(); };
  }, [markers, colors]);
  return (
    <div className={className} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
