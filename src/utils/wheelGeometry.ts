import type { WheelDescriptor } from '../types/flavorWheel';

export interface Point {
  x: number;
  y: number;
}

/**
 * Converts clockwise degrees (0 = 12 o'clock / top) into SVG Cartesian coordinates.
 */
export function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleInDegrees: number
): Point {
  const rad = ((angleInDegrees - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

/**
 * Builds an SVG path string for an annular wedge between innerRadius and outerRadius,
 * spanning clockwise from startAngle to endAngle (in degrees, 0 = 12 o'clock).
 */
export function describeAnnularWedge(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number
): string {
  const sweep = endAngle >= startAngle ? endAngle - startAngle : endAngle + 360 - startAngle;
  const largeArcFlag = sweep > 180 ? 1 : 0;

  const outerStart = polarToCartesian(cx, cy, outerRadius, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerRadius, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerRadius, endAngle);
  const innerStart = polarToCartesian(cx, cy, innerRadius, startAngle);

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerRadius.toFixed(2)} ${outerRadius.toFixed(2)} 0 ${largeArcFlag} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerRadius.toFixed(2)} ${innerRadius.toFixed(2)} 0 ${largeArcFlag} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

/**
 * Computes the midpoint angle (normalized to [0, 360)) and Cartesian center of a wedge.
 */
export function getWedgeMidpoint(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number
): Point {
  const span = endAngle >= startAngle ? endAngle - startAngle : endAngle + 360 - startAngle;
  const midAngle = (startAngle + span / 2) % 360;
  const midRadius = (innerRadius + outerRadius) / 2;
  return polarToCartesian(cx, cy, midRadius, midAngle);
}

/**
 * Keyboard navigation helper across the flavor wheel:
 * - 'next' / 'prev': moves clockwise or counter-clockwise within the same ring.
 * - 'inward': moves to the parent block (towards Ring 1).
 * - 'outward': moves to the first child block (towards Ring 3).
 */
export function getKeyboardNavigationTarget(
  current: WheelDescriptor,
  direction: 'next' | 'prev' | 'inward' | 'outward',
  allDescriptors: WheelDescriptor[],
  byId: Map<string, WheelDescriptor>
): WheelDescriptor | null {
  if (direction === 'inward') {
    return current.parentId ? byId.get(current.parentId) ?? null : null;
  }

  if (direction === 'outward') {
    if (current.childrenIds.length === 0) return null;
    return byId.get(current.childrenIds[0]) ?? null;
  }

  const sameRing = allDescriptors
    .filter((d) => d.ring === current.ring)
    .sort((a, b) => ((a.startAngle + 10) % 360) - ((b.startAngle + 10) % 360));

  const idx = sameRing.findIndex((d) => d.id === current.id);
  if (idx === -1 || sameRing.length === 0) return null;

  const delta = direction === 'next' ? 1 : -1;
  const targetIdx = (idx + delta + sameRing.length) % sameRing.length;
  return sameRing[targetIdx] ?? null;
}

export interface WheelCamera {
  zoom: number;
  panX: number;
  panY: number;
}

export const MIN_WHEEL_ZOOM = 1;
export const MAX_WHEEL_ZOOM = 3.2;
export const WHEEL_ZOOM_STEPS = [1, 1.5, 2.1, 2.7, 3.2] as const;

export const DEFAULT_WHEEL_CAMERA: WheelCamera = {
  zoom: 1,
  panX: 0,
  panY: 0,
};

/**
 * Clamps zoom to [MIN_WHEEL_ZOOM, MAX_WHEEL_ZOOM].
 */
export function clampWheelZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return MIN_WHEEL_ZOOM;
  return Math.max(MIN_WHEEL_ZOOM, Math.min(MAX_WHEEL_ZOOM, zoom));
}

/**
 * Clamps pan offsets (in percentage of stage size) so the zoomed wheel stays
 * flush within the viewport without exposing empty border margins.
 */
export function clampCameraPan(panX: number, panY: number, zoom: number): { panX: number; panY: number } {
  const safeZoom = clampWheelZoom(zoom);
  if (safeZoom <= 1.001) {
    return { panX: 0, panY: 0 };
  }
  const limit = ((safeZoom - 1) / safeZoom) * 50;
  return {
    panX: Math.max(-limit, Math.min(limit, panX)),
    panY: Math.max(-limit, Math.min(limit, panY)),
  };
}

/**
 * Computes angular span (in degrees) of a wedge, accounting for 360->0 wraparound.
 */
export function getWedgeAngularSpan(startAngle: number, endAngle: number): number {
  return endAngle >= startAngle ? endAngle - startAngle : endAngle + 360 - startAngle;
}

/**
 * Computes an adaptive progressive drill-down camera for a selected descriptor:
 * - Ring 1 frames the entire branch from Ring 1 through Ring 3 so narrow outer wedges enlarge immediately.
 * - Ring 2 with children frames Ring 2 + Ring 3 tightly so leaf wedges become comfortable touch targets.
 * - Ring 3 (or Ring 2 leaf) centers cleanly on the selected block and its outer English label.
 */
export function computeSectorFocusCamera(
  descriptor: WheelDescriptor,
  center: Point,
  viewBoxSize = 1000
): WheelCamera {
  const span = getWedgeAngularSpan(descriptor.startAngle, descriptor.endAngle);
  const midAngle = (descriptor.startAngle + span / 2) % 360;

  let focusRadius: number;
  let targetZoom: number;

  if (descriptor.ring === 1) {
    focusRadius = 285;
    if (span >= 45) {
      targetZoom = 1.9;
    } else if (span >= 25) {
      targetZoom = 2.15;
    } else {
      targetZoom = 2.4;
    }
  } else if (descriptor.ring === 2) {
    if (descriptor.childrenIds.length > 0) {
      focusRadius = 350;
      targetZoom = span >= 22 ? 2.35 : 2.55;
    } else {
      focusRadius = 245;
      targetZoom = 2.3;
    }
  } else {
    focusRadius = 380;
    targetZoom = 2.65;
  }

  const targetPoint = polarToCartesian(center.x, center.y, focusRadius, midAngle);
  const rawPanX = ((center.x - targetPoint.x) / viewBoxSize) * 100;
  const rawPanY = ((center.y - targetPoint.y) / viewBoxSize) * 100;
  const clamped = clampCameraPan(rawPanX, rawPanY, targetZoom);

  return {
    zoom: targetZoom,
    panX: clamped.panX,
    panY: clamped.panY,
  };
}

/**
 * Computes the next camera state during a two-finger pinch gesture so the exact wheel
 * point under the initial pinch midpoint stays pinned beneath the fingers.
 *
 * Midpoints are expressed in stage percentage relative to the stage center ([-50, +50]).
 */
export function computePinchCamera(
  startCamera: WheelCamera,
  startMidpointPct: Point,
  currentMidpointPct: Point,
  scaleRatio: number
): WheelCamera {
  const safeRatio = Number.isFinite(scaleRatio) && scaleRatio > 0 ? scaleRatio : 1;
  const nextZoom = clampWheelZoom(startCamera.zoom * safeRatio);

  // Wheel point (in % relative to center) initially under startMidpointPct
  const wheelX = startMidpointPct.x / startCamera.zoom - startCamera.panX;
  const wheelY = startMidpointPct.y / startCamera.zoom - startCamera.panY;

  const rawPanX = currentMidpointPct.x / nextZoom - wheelX;
  const rawPanY = currentMidpointPct.y / nextZoom - wheelY;
  const clamped = clampCameraPan(rawPanX, rawPanY, nextZoom);

  return {
    zoom: nextZoom,
    panX: clamped.panX,
    panY: clamped.panY,
  };
}

export interface SvgViewBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Converts a WheelCamera (zoom, panX%, panY%) into an exact SVG viewBox rectangle.
 * Zooming via native SVG viewBox avoids GPU-layer texture upscaling blur so both
 * high-DPI artwork and vector SVG files stay razor-sharp at any zoom level.
 */
export function cameraToViewBox(camera: WheelCamera, viewBoxSize = 1000): SvgViewBox {
  const safeZoom = clampWheelZoom(camera.zoom);
  const clamped = clampCameraPan(camera.panX, camera.panY, safeZoom);
  const width = viewBoxSize / safeZoom;
  const height = viewBoxSize / safeZoom;
  const centerX = viewBoxSize / 2 - (clamped.panX / 100) * viewBoxSize;
  const centerY = viewBoxSize / 2 - (clamped.panY / 100) * viewBoxSize;
  return {
    x: centerX - width / 2,
    y: centerY - height / 2,
    width,
    height,
  };
}


