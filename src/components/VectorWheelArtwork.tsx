import React, { useEffect, useState } from 'react';

interface ParsedPath {
  d: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: string;
  fillRule?: 'nonzero' | 'evenodd';
}

interface ParsedVectorArtwork {
  backgroundFill: string;
  paths: ParsedPath[];
}

const artworkCache = new Map<string, ParsedVectorArtwork>();
const pendingRequests = new Map<string, Promise<ParsedVectorArtwork>>();

async function loadVectorArtwork(src: string): Promise<ParsedVectorArtwork> {
  const cached = artworkCache.get(src);
  if (cached) return cached;

  const inflight = pendingRequests.get(src);
  if (inflight) return inflight;

  const request = fetch(src)
    .then((res) => {
      if (!res.ok) throw new Error(`Failed to fetch vector wheel (${res.status})`);
      return res.text();
    })
    .then((svgText) => {
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgText, 'image/svg+xml');
      const rectEl = doc.querySelector('svg > rect');
      const backgroundFill = rectEl?.getAttribute('fill') ?? '#dbdad9';

      const pathNodes = doc.querySelectorAll('path');
      const paths: ParsedPath[] = [];
      pathNodes.forEach((node) => {
        const d = node.getAttribute('d');
        if (!d) return;
        const fill = node.getAttribute('fill') ?? undefined;
        const stroke = node.getAttribute('stroke') ?? undefined;
        const strokeWidth = node.getAttribute('stroke-width') ?? undefined;
        const rawRule = node.getAttribute('fill-rule');
        const fillRule =
          rawRule === 'evenodd' || rawRule === 'nonzero' ? rawRule : undefined;
        paths.push({ d, fill, stroke, strokeWidth, fillRule });
      });

      if (paths.length === 0) {
        throw new Error('Vector wheel SVG contained no paths');
      }

      const parsed: ParsedVectorArtwork = { backgroundFill, paths };
      artworkCache.set(src, parsed);
      pendingRequests.delete(src);
      return parsed;
    })
    .catch((err) => {
      pendingRequests.delete(src);
      throw err;
    });

  pendingRequests.set(src, request);
  return request;
}

interface VectorWheelArtworkProps {
  src: string;
  viewBoxSize: number;
  onError: () => void;
}

/**
 * Renders the official SCA Flavor Wheel vector SVG paths natively inside the parent
 * zoomable SVG stage so every curve and Persian/English glyph stays razor-sharp at
 * any zoom level in Chrome, Safari, iOS, and Firefox. Falls back to `<image>` on frame 0.
 */
export const VectorWheelArtwork = React.memo(function VectorWheelArtwork({
  src,
  viewBoxSize,
  onError,
}: VectorWheelArtworkProps) {
  const [artwork, setArtwork] = useState<ParsedVectorArtwork | null>(
    () => artworkCache.get(src) ?? null
  );

  useEffect(() => {
    const cached = artworkCache.get(src);
    if (cached) {
      setArtwork(cached);
      return;
    }

    let cancelled = false;
    loadVectorArtwork(src)
      .then((parsed) => {
        if (!cancelled) setArtwork(parsed);
      })
      .catch(() => {
        if (!cancelled) onError();
      });

    return () => {
      cancelled = true;
    };
  }, [src, onError]);

  if (!artwork) {
    return (
      <image
        href={src}
        x={0}
        y={0}
        width={viewBoxSize}
        height={viewBoxSize}
        preserveAspectRatio="xMidYMid meet"
        onError={onError}
        className="pointer-events-none select-none"
      />
    );
  }

  return (
    <g
      data-testid="vector-wheel-artwork"
      data-artwork-src={src}
      className="pointer-events-none select-none"
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill={artwork.backgroundFill} />
      {artwork.paths.map((p, idx) => (
        <path
          key={idx}
          d={p.d}
          fill={p.fill}
          stroke={p.stroke}
          strokeWidth={p.strokeWidth}
          fillRule={p.fillRule}
        />
      ))}
    </g>
  );
});
