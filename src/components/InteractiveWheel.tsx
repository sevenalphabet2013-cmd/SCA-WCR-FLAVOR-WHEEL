import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Focus, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import type { AppLanguage, WheelDescriptor } from '../types/flavorWheel';
import {
  descriptorById,
  flavorWheelDataset,
  formatLocaleDigits,
  getBreadcrumbPath,
  getLineageIds,
} from '../utils/wheelData';
import {
  cameraToViewBox,
  clampCameraPan,
  computePinchCamera,
  computeSectorFocusCamera,
  DEFAULT_WHEEL_CAMERA,
  describeAnnularWedge,
  getKeyboardNavigationTarget,
  MAX_WHEEL_ZOOM,
  MIN_WHEEL_ZOOM,
  WHEEL_ZOOM_STEPS,
  type WheelCamera,
} from '../utils/wheelGeometry';
import { VectorWheelArtwork } from './VectorWheelArtwork';

function formatViewBox(camera: WheelCamera, viewBoxSize: number): string {
  const vb = cameraToViewBox(camera, viewBoxSize);
  return `${vb.x.toFixed(2)} ${vb.y.toFixed(2)} ${vb.width.toFixed(2)} ${vb.height.toFixed(2)}`;
}

interface InteractiveWheelProps {
  selectedId: string | null;
  onSelect: (id: string) => void;
  onJumpToCard?: () => void;
  lang: AppLanguage;
}

function isCompactViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth < 1024;
}

export function InteractiveWheel({
  selectedId,
  onSelect,
  onJumpToCard,
  lang,
}: InteractiveWheelProps) {
  const isFa = lang === 'fa';
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [camera, setCamera] = useState<WheelCamera>(DEFAULT_WHEEL_CAMERA);
  const [imageError, setImageError] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const wedgeRefs = useRef<Map<string, SVGGElement>>(new Map());
  const cameraRef = useRef<WheelCamera>(DEFAULT_WHEEL_CAMERA);
  const renderedCameraRef = useRef<WheelCamera>(DEFAULT_WHEEL_CAMERA);
  const isGestureActiveRef = useRef<boolean>(false);
  const animFrameRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');
  const suppressClickUntilRef = useRef<number>(0);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
    moved: false,
  });

  const pinchStateRef = useRef<{
    active: boolean;
    startDist: number;
    startMidpointPct: { x: number; y: number };
    startCamera: WheelCamera;
  }>({
    active: false,
    startDist: 0,
    startMidpointPct: { x: 0, y: 0 },
    startCamera: DEFAULT_WHEEL_CAMERA,
  });

  const updateCamera = useCallback((next: WheelCamera) => {
    cameraRef.current = next;
    setCamera(next);
  }, []);

  const zoom = camera.zoom;
  const isZoomed = zoom > 1.02;
  const { wheelImage, descriptors } = flavorWheelDataset;
  const { cx, cy } = { cx: wheelImage.center.x, cy: wheelImage.center.y };
  const wheelArtworkSrc = isFa
    ? wheelImage.pathFa ?? wheelImage.path
    : wheelImage.pathEn ?? wheelImage.path;
  const initialViewBoxRef = useRef<string>(
    formatViewBox(DEFAULT_WHEEL_CAMERA, wheelImage.viewBoxSize)
  );

  const handleArtworkError = useCallback(() => setImageError(true), []);

  useEffect(() => {
    setImageError(false);
  }, [wheelArtworkSrc]);

  // Drive SVG viewBox directly (instant during pinch/drag, smooth rAF ease-out on click/reset)
  // so the browser re-rasterizes artwork & vector wedges at full native device resolution.
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    const from = renderedCameraRef.current;
    const to = camera;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delta =
      Math.abs(to.zoom - from.zoom) +
      Math.abs(to.panX - from.panX) +
      Math.abs(to.panY - from.panY);

    if (isGestureActiveRef.current || reducedMotion || delta < 0.001) {
      renderedCameraRef.current = to;
      svgEl.setAttribute('viewBox', formatViewBox(to, wheelImage.viewBoxSize));
      return;
    }

    const startTime = performance.now();
    const duration = 240;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      const current: WheelCamera = {
        zoom: from.zoom + (to.zoom - from.zoom) * eased,
        panX: from.panX + (to.panX - from.panX) * eased,
        panY: from.panY + (to.panY - from.panY) * eased,
      };
      renderedCameraRef.current = current;
      svgEl.setAttribute('viewBox', formatViewBox(current, wheelImage.viewBoxSize));

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(tick);
      } else {
        animFrameRef.current = null;
      }
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [camera, wheelImage.viewBoxSize]);

  const lineageIds = useMemo(() => getLineageIds(selectedId), [selectedId]);
  const activePreviewId = hoveredId ?? focusedId ?? selectedId;
  const activePreview = activePreviewId ? descriptorById.get(activePreviewId) ?? null : null;

  // Precompute SVG paths for all 110 wedges once
  const wedgeGeometry = useMemo(() => {
    return descriptors.map((d) => {
      const ringSpec = wheelImage.rings[d.ring];
      const visualPath = describeAnnularWedge(
        cx,
        cy,
        ringSpec.inner,
        ringSpec.outer,
        d.startAngle,
        d.endAngle
      );
      const hitOuter = d.ring === 3 ? wheelImage.rings[3].hitOuter : ringSpec.outer;
      const hitPath =
        d.ring === 3
          ? describeAnnularWedge(cx, cy, ringSpec.inner, hitOuter, d.startAngle, d.endAngle)
          : visualPath;

      const breadcrumb = getBreadcrumbPath(d.id);
      const ariaLabel = isFa
        ? `${d.faName} (${d.enName}) — مسیر: ${breadcrumb.map((b) => b.faName).join(' ← ')}`
        : `${d.enName} — Path: ${breadcrumb.map((b) => b.enName).join(' → ')}`;

      return {
        descriptor: d,
        visualPath,
        hitPath,
        ariaLabel,
      };
    });
  }, [descriptors, wheelImage, cx, cy, isFa]);

  const focusDescriptor = useCallback(
    (descriptorId: string, preserveHigherZoom = false) => {
      const node = descriptorById.get(descriptorId);
      if (!node) return;
      const target = computeSectorFocusCamera(node, wheelImage.center, wheelImage.viewBoxSize);
      if (preserveHigherZoom && cameraRef.current.zoom > target.zoom) {
        const keepZoom = cameraRef.current.zoom;
        const clamped = clampCameraPan(target.panX, target.panY, keepZoom);
        updateCamera({ zoom: keepZoom, panX: clamped.panX, panY: clamped.panY });
      } else {
        updateCamera(target);
      }
    },
    [wheelImage.center, wheelImage.viewBoxSize, updateCamera]
  );

  // On mobile viewports, smoothly auto-focus whenever a descriptor is selected
  // (including selections from the hierarchy explorer, search, or card sub-branches).
  useEffect(() => {
    if (!selectedId) return;
    if (isCompactViewport()) {
      const node = descriptorById.get(selectedId);
      focusDescriptor(selectedId, node?.ring === 3);
    }
  }, [selectedId, focusDescriptor]);

  // Native two-finger pinch-to-zoom listener with { passive: false } for iOS Safari & Android Chrome
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const getTouchMetrics = (touches: TouchList) => {
      const rect = stageEl.getBoundingClientRect();
      const t1 = touches[0];
      const t2 = touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const midClientX = (t1.clientX + t2.clientX) / 2;
      const midClientY = (t1.clientY + t2.clientY) / 2;
      const midPctX = rect.width > 0 ? ((midClientX - rect.left) / rect.width - 0.5) * 100 : 0;
      const midPctY = rect.height > 0 ? ((midClientY - rect.top) / rect.height - 0.5) * 100 : 0;
      return {
        dist: Math.max(dist, 8),
        midPct: { x: midPctX, y: midPctY },
      };
    };

    const handleTouchStart = (e: TouchEvent) => {
      lastPointerTypeRef.current = 'touch';
      if (e.touches.length === 2) {
        e.preventDefault();
        // Cancel any ongoing single-finger pan when a second finger lands
        dragStateRef.current.active = false;
        dragStateRef.current.pointerId = null;

        const { dist, midPct } = getTouchMetrics(e.touches);
        pinchStateRef.current = {
          active: true,
          startDist: dist,
          startMidpointPct: midPct,
          startCamera: { ...cameraRef.current },
        };
        isGestureActiveRef.current = true;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStateRef.current.active) {
        e.preventDefault();
        const { dist, midPct } = getTouchMetrics(e.touches);
        const ratio = dist / pinchStateRef.current.startDist;
        const nextCamera = computePinchCamera(
          pinchStateRef.current.startCamera,
          pinchStateRef.current.startMidpointPct,
          midPct,
          ratio
        );
        updateCamera(nextCamera);
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (pinchStateRef.current.active && e.touches.length < 2) {
        pinchStateRef.current.active = false;
        isGestureActiveRef.current = false;
        suppressClickUntilRef.current = Date.now() + 200;
      }
    };

    stageEl.addEventListener('touchstart', handleTouchStart, { passive: false });
    stageEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    stageEl.addEventListener('touchend', handleTouchEnd);
    stageEl.addEventListener('touchcancel', handleTouchEnd);

    return () => {
      stageEl.removeEventListener('touchstart', handleTouchStart);
      stageEl.removeEventListener('touchmove', handleTouchMove);
      stageEl.removeEventListener('touchend', handleTouchEnd);
      stageEl.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [updateCamera]);

  const handleZoomIn = () => {
    const nextStep =
      WHEEL_ZOOM_STEPS.find((step) => step > cameraRef.current.zoom + 0.05) ?? MAX_WHEEL_ZOOM;
    const clamped = clampCameraPan(cameraRef.current.panX, cameraRef.current.panY, nextStep);
    updateCamera({ zoom: nextStep, panX: clamped.panX, panY: clamped.panY });
  };

  const handleZoomOut = () => {
    const prevSteps = WHEEL_ZOOM_STEPS.filter((step) => step < cameraRef.current.zoom - 0.05);
    const nextStep = prevSteps.length > 0 ? prevSteps[prevSteps.length - 1] : MIN_WHEEL_ZOOM;
    const clamped = clampCameraPan(cameraRef.current.panX, cameraRef.current.panY, nextStep);
    updateCamera({ zoom: nextStep, panX: clamped.panX, panY: clamped.panY });
  };

  const handleResetView = () => {
    updateCamera(DEFAULT_WHEEL_CAMERA);
  };

  const handleFocusSelectedWedge = () => {
    if (!selectedId) return;
    focusDescriptor(selectedId, false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    lastPointerTypeRef.current = e.pointerType;
    if (pinchStateRef.current.active) return;
    if (cameraRef.current.zoom <= 1.01) return;
    // Only initiate pan on primary button / touch
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: cameraRef.current.panX,
      origPanY: cameraRef.current.panY,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchStateRef.current.active) return;
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId || !stageRef.current) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.moved && Math.hypot(dx, dy) > 8) {
      drag.moved = true;
      isGestureActiveRef.current = true;
    }

    if (drag.moved) {
      const rect = stageRef.current.getBoundingClientRect();
      const currentZoom = cameraRef.current.zoom;
      const pctX = (dx / rect.width / currentZoom) * 100;
      const pctY = (dy / rect.height / currentZoom) * 100;
      const clamped = clampCameraPan(drag.origPanX + pctX, drag.origPanY + pctY, currentZoom);
      updateCamera({ zoom: currentZoom, panX: clamped.panX, panY: clamped.panY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (drag.active && (drag.pointerId === null || drag.pointerId === e.pointerId)) {
      const wasMoved = drag.moved;
      drag.active = false;
      drag.pointerId = null;
      drag.moved = false;
      isGestureActiveRef.current = false;
      if (wasMoved) {
        suppressClickUntilRef.current = Date.now() + 120;
      }
    }
  };

  const handleWedgeClick = (id: string) => {
    if (Date.now() < suppressClickUntilRef.current) return;
    if (isCompactViewport() || lastPointerTypeRef.current === 'touch') {
      const node = descriptorById.get(id);
      focusDescriptor(id, node?.ring === 3);
    }
    onSelect(id);
  };

  const handleWedgeKeyDown = (e: React.KeyboardEvent<SVGGElement>, descriptor: WheelDescriptor) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (isCompactViewport()) {
        focusDescriptor(descriptor.id, descriptor.ring === 3);
      }
      onSelect(descriptor.id);
      return;
    }

    let direction: 'next' | 'prev' | 'inward' | 'outward' | null = null;
    if (e.key === 'ArrowRight') direction = 'next';
    else if (e.key === 'ArrowLeft') direction = 'prev';
    else if (e.key === 'ArrowUp') direction = 'outward';
    else if (e.key === 'ArrowDown') direction = 'inward';

    if (direction) {
      e.preventDefault();
      const target = getKeyboardNavigationTarget(
        descriptor,
        direction,
        descriptors,
        descriptorById
      );
      if (target) {
        const el = wedgeRefs.current.get(target.id);
        el?.focus();
        setFocusedId(target.id);
      }
    }
  };

  return (
    <section
      aria-label={isFa ? 'چرخهٔ طعمی قهوه‌آزمایان SCA' : "SCA Coffee Taster's Flavor Wheel"}
      className="bg-[#DBDAD9] border border-[#D8D6CE] rounded-2xl overflow-hidden flex flex-col"
    >
      {/* Top Wheel Toolbar */}
      <div className="px-3 sm:px-4 py-2 bg-white/85 backdrop-blur-sm border-b border-[#DCDAD2] flex items-center justify-between gap-2 sm:gap-3">
        <div className="min-w-0 flex items-center gap-2 text-xs text-[#5C564E]">
          {activePreview ? (
            <>
              <span
                className="w-3 h-3 rounded-xs shrink-0 border border-black/15"
                style={{ backgroundColor: activePreview.color }}
                aria-hidden="true"
              />
              {isFa ? (
                <>
                  <span className="font-semibold text-[#1F1C18] truncate">
                    {activePreview.faName}
                  </span>
                  <span aria-hidden="true" className="hidden sm:inline">
                    ·
                  </span>
                  <span className="font-en text-[#5C564E] truncate hidden sm:inline">
                    {activePreview.enName}
                  </span>
                </>
              ) : (
                <span className="font-semibold text-[#1F1C18] truncate">
                  {activePreview.enName}
                </span>
              )}
            </>
          ) : (
            <span className="truncate">
              {isFa
                ? 'برای زوم و مشاهده، یک دسته را لمس کنید'
                : 'Tap any category to zoom & explore'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {selectedId && onJumpToCard && (
            <button
              type="button"
              onClick={onJumpToCard}
              className="lg:hidden min-h-[36px] px-2.5 text-xs font-semibold text-[#1B6B4A] bg-[#1B6B4A]/10 hover:bg-[#1B6B4A]/15 rounded-lg inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <span>{isFa ? 'توضیح' : 'Details'}</span>
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          {selectedId && (
            <button
              type="button"
              onClick={handleFocusSelectedWedge}
              title={isFa ? 'بزرگ‌نمایی روی بخش انتخاب‌شده' : 'Focus selected descriptor'}
              aria-label={isFa ? 'بزرگ‌نمایی روی بخش انتخاب‌شده' : 'Focus selected descriptor'}
              className="hidden sm:inline-flex min-h-[36px] min-w-[36px] px-2 items-center justify-center rounded-lg text-[#4A453E] hover:text-[#1F1C18] hover:bg-black/5 transition-colors focus-visible:outline-2 focus-visible:outline-[#1B6B4A]"
            >
              <Focus className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={!isZoomed}
            title={isFa ? 'کوچک‌نمایی' : 'Zoom out'}
            aria-label={isFa ? 'کوچک‌نمایی چرخه' : 'Zoom out wheel'}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#4A453E] hover:text-[#1F1C18] hover:bg-black/5 disabled:opacity-35 disabled:pointer-events-none transition-colors focus-visible:outline-2 focus-visible:outline-[#1B6B4A]"
          >
            <ZoomOut className="w-4 h-4" aria-hidden="true" />
          </button>
          <span
            data-testid="wheel-zoom-readout"
            className="text-xs font-medium text-[#5C564E] tabular-nums w-9 sm:w-10 text-center select-none"
          >
            {formatLocaleDigits(Math.round(zoom * 100), lang)}
            {isFa ? '٪' : '%'}
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_WHEEL_ZOOM - 0.02}
            title={isFa ? 'بزرگ‌نمایی' : 'Zoom in'}
            aria-label={isFa ? 'بزرگ‌نمایی چرخه' : 'Zoom in wheel'}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-[#4A453E] hover:text-[#1F1C18] hover:bg-black/5 disabled:opacity-35 disabled:pointer-events-none transition-colors focus-visible:outline-2 focus-visible:outline-[#1B6B4A]"
          >
            <ZoomIn className="w-4 h-4" aria-hidden="true" />
          </button>
          {isZoomed && (
            <button
              type="button"
              onClick={handleResetView}
              title={isFa ? 'بازنشانی نما' : 'Reset view'}
              aria-label={isFa ? 'بازنشانی بزرگ‌نمایی چرخه' : 'Reset wheel zoom'}
              className="hidden sm:inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#4A453E] hover:text-[#1F1C18] hover:bg-black/5 transition-colors focus-visible:outline-2 focus-visible:outline-[#1B6B4A]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Square Interactive Stage */}
      <div
        ref={stageRef}
        data-testid="wheel-stage"
        data-zoom={zoom.toFixed(2)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative w-full aspect-square max-h-[calc(100vh-11.5rem)] mx-auto overflow-hidden select-none ${
          isZoomed ? 'cursor-grab active:cursor-grabbing touch-none' : 'touch-pan-y'
        }`}
      >
        {imageError && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#DBDAD9] text-sm text-[#4A453E] pointer-events-none px-4 text-center">
            {isFa
              ? 'تصویر اصلی چرخه در دسترس نیست؛ ناحیه‌های تعاملی همچنان فعال هستند.'
              : 'Original wheel image is unavailable; interactive sectors remain active.'}
          </div>
        )}

        {/* Unified Native-SVG Camera Stage (true vector artwork + 110 interactive wedges zoom losslessly via viewBox) */}
        <svg
          ref={svgRef}
          viewBox={initialViewBoxRef.current}
          className="w-full h-full block"
          role="group"
          aria-label={
            isFa
              ? 'ناحیه‌های تعاملی چرخهٔ طعمی قهوه‌آزمایان از حلقهٔ داخلی تا بیرونی'
              : "Interactive SCA Coffee Taster's Flavor Wheel sectors from inner to outer ring"
          }
        >
          {/* Authentic True-Vector SCA Coffee Taster's Flavor Wheel Artwork (Farsi / English) */}
          {!imageError && (
            <VectorWheelArtwork
              src={wheelArtworkSrc}
              viewBoxSize={wheelImage.viewBoxSize}
              onError={handleArtworkError}
            />
          )}

          {/* Render wedges cleanly so Ring 1, Ring 2, and Ring 3 never overlap */}
            {wedgeGeometry.map(({ descriptor, visualPath, hitPath, ariaLabel }) => {
              const isSelected = selectedId === descriptor.id;
              const isAncestor = !isSelected && lineageIds.has(descriptor.id);
              const isHovered = hoveredId === descriptor.id;
              const isFocused = focusedId === descriptor.id;
              const isDimmed = Boolean(selectedId) && !isSelected && !isAncestor && !isHovered;

              return (
                <g
                  key={descriptor.id}
                  ref={(el) => {
                    if (el) wedgeRefs.current.set(descriptor.id, el);
                    else wedgeRefs.current.delete(descriptor.id);
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={ariaLabel}
                  aria-pressed={isSelected}
                  data-descriptor-id={descriptor.id}
                  data-ring={descriptor.ring}
                  className="wheel-wedge cursor-pointer"
                  onClick={() => handleWedgeClick(descriptor.id)}
                  onMouseEnter={() => setHoveredId(descriptor.id)}
                  onMouseLeave={() => setHoveredId((prev) => (prev === descriptor.id ? null : prev))}
                  onFocus={() => setFocusedId(descriptor.id)}
                  onBlur={() => setFocusedId((prev) => (prev === descriptor.id ? null : prev))}
                  onKeyDown={(e) => handleWedgeKeyDown(e, descriptor)}
                >
                  {/* Transparent clickable hit area (for Ring 3 includes the outer English text label!) */}
                  <path d={hitPath} fill="transparent" />

                  {/* Visual wedge feedback strictly on the colored block */}
                  <path
                    d={visualPath}
                    fill={
                      isSelected
                        ? 'rgba(255, 255, 255, 0.16)'
                        : isHovered || isFocused
                        ? 'rgba(255, 255, 255, 0.24)'
                        : isDimmed
                        ? 'rgba(28, 25, 23, 0.08)'
                        : 'transparent'
                    }
                    stroke={
                      isFocused
                        ? '#1B6B4A'
                        : isSelected
                        ? '#1F1C18'
                        : isAncestor
                        ? '#1F1C18'
                        : isHovered
                        ? '#1F1C18'
                        : 'transparent'
                    }
                    strokeWidth={
                      isFocused ? 4.2 : isSelected ? 3.2 : isAncestor ? 2 : isHovered ? 2.2 : 0
                    }
                    strokeLinejoin="round"
                    className="transition-opacity duration-150 pointer-events-none"
                  />

                  {/* Crisp inner white contrast halo for active/focused wedge on dark colors */}
                  {(isSelected || isFocused) && (
                    <path
                      d={visualPath}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth={isFocused ? 1.8 : 1.4}
                      strokeLinejoin="round"
                      className="pointer-events-none"
                    />
                  )}
                </g>
              );
            })}

            {/* Subtle central hub readout inside the hollow inner circle of the SCA wheel */}
            <g className="pointer-events-none select-none">
              <circle
                cx={cx}
                cy={cy}
                r={86}
                fill="rgba(246, 245, 241, 0.88)"
                stroke="rgba(31, 28, 24, 0.08)"
                strokeWidth={1.2}
              />
              {activePreview ? (
                isFa ? (
                  <>
                    <circle
                      cx={cx}
                      cy={cy - 34}
                      r={9}
                      fill={activePreview.color}
                      stroke="rgba(0,0,0,0.2)"
                      strokeWidth={1}
                    />
                    <text
                      x={cx}
                      y={cy - 4}
                      textAnchor="middle"
                      fill="#1F1C18"
                      fontSize={activePreview.faName.length > 16 ? 13 : 16}
                      fontWeight="700"
                      style={{ fontFamily: 'var(--font-fa)' }}
                    >
                      {activePreview.faName.length > 20
                        ? `${activePreview.faName.slice(0, 19)}…`
                        : activePreview.faName}
                    </text>
                    <text
                      x={cx}
                      y={cy + 20}
                      textAnchor="middle"
                      fill="#5C564E"
                      fontSize={activePreview.enName.length > 15 ? 11 : 13}
                      fontWeight="600"
                      style={{ fontFamily: 'var(--font-en)', direction: 'ltr' }}
                    >
                      {activePreview.enName}
                    </text>
                    <text
                      x={cx}
                      y={cy + 44}
                      textAnchor="middle"
                      fill="#7A736A"
                      fontSize={11}
                      style={{ fontFamily: 'var(--font-fa)' }}
                    >
                      {activePreview.page !== null
                        ? `صفحهٔ ${formatLocaleDigits(activePreview.page, lang)} WCR`
                        : activePreview.matchStatus === 'needs_review'
                        ? 'نیازمند بازبینی'
                        : 'عنوان دسته'}
                    </text>
                  </>
                ) : (
                  <>
                    <circle
                      cx={cx}
                      cy={cy - 32}
                      r={9}
                      fill={activePreview.color}
                      stroke="rgba(0,0,0,0.2)"
                      strokeWidth={1}
                    />
                    <text
                      x={cx}
                      y={cy + 4}
                      textAnchor="middle"
                      fill="#1F1C18"
                      fontSize={
                        activePreview.enName.length > 16
                          ? 12
                          : activePreview.enName.length > 11
                          ? 14
                          : 16
                      }
                      fontWeight="700"
                      style={{ fontFamily: 'var(--font-en)', direction: 'ltr' }}
                    >
                      {activePreview.enName.length > 20
                        ? `${activePreview.enName.slice(0, 19)}…`
                        : activePreview.enName}
                    </text>
                    <text
                      x={cx}
                      y={cy + 30}
                      textAnchor="middle"
                      fill="#5C564E"
                      fontSize={11}
                      fontWeight="500"
                      style={{ fontFamily: 'var(--font-en)', direction: 'ltr' }}
                    >
                      {activePreview.page !== null
                        ? `WCR p. ${activePreview.page}`
                        : activePreview.matchStatus === 'needs_review'
                        ? 'Needs review'
                        : 'Category header'}
                    </text>
                  </>
                )
              ) : isFa ? (
                <>
                  <text
                    x={cx}
                    y={cy - 18}
                    textAnchor="middle"
                    fill="#1F1C18"
                    fontSize={14}
                    fontWeight="700"
                    style={{ fontFamily: 'var(--font-fa)' }}
                  >
                    چرخهٔ طعمی
                  </text>
                  <text
                    x={cx}
                    y={cy + 3}
                    textAnchor="middle"
                    fill="#1F1C18"
                    fontSize={14}
                    fontWeight="700"
                    style={{ fontFamily: 'var(--font-fa)' }}
                  >
                    قهوه‌آزمایان
                  </text>
                  <text
                    x={cx}
                    y={cy + 27}
                    textAnchor="middle"
                    fill="#5C564E"
                    fontSize={11}
                    style={{ fontFamily: 'var(--font-fa)' }}
                  >
                    یک بلوک انتخاب کنید
                  </text>
                </>
              ) : (
                <>
                  <text
                    x={cx}
                    y={cy - 18}
                    textAnchor="middle"
                    fill="#1F1C18"
                    fontSize={13}
                    fontWeight="700"
                    style={{ fontFamily: 'var(--font-en)', direction: 'ltr' }}
                  >
                    Coffee Taster&apos;s
                  </text>
                  <text
                    x={cx}
                    y={cy + 3}
                    textAnchor="middle"
                    fill="#1F1C18"
                    fontSize={13}
                    fontWeight="700"
                    style={{ fontFamily: 'var(--font-en)', direction: 'ltr' }}
                  >
                    Flavor Wheel
                  </text>
                  <text
                    x={cx}
                    y={cy + 27}
                    textAnchor="middle"
                    fill="#5C564E"
                    fontSize={11}
                    style={{ fontFamily: 'var(--font-en)', direction: 'ltr' }}
                  >
                    Select a block
                  </text>
                </>
              )}
            </g>
          </svg>

        {/* Floating One-Tap Full-Wheel Reset Control when zoomed in */}
        {isZoomed && (
          <button
            type="button"
            onClick={handleResetView}
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            aria-label={isFa ? 'بازگشت به نمای کل چرخه' : 'Reset to full wheel view'}
            className="absolute bottom-3 end-3 z-10 min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 rounded-xl bg-white/92 backdrop-blur-md border border-[#D8D6CE] shadow-sm text-xs font-semibold text-[#1F1C18] hover:bg-white active:scale-[0.98] transition-all focus-visible:outline-2 focus-visible:outline-[#1B6B4A]"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#1B6B4A]" aria-hidden="true" />
            <span>{isFa ? 'نمای کل چرخه' : 'Full wheel'}</span>
          </button>
        )}
      </div>

      {/* Subtle Footer Attribution & Gesture / Keyboard Hint */}
      <div className="px-3 sm:px-4 py-2 bg-white/80 border-t border-[#DCDAD2] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B655D]">
        <span className="sm:hidden">
          {isFa
            ? 'لمس دسته برای زوم خودکار · دو انگشت برای زوم و جابه‌جایی'
            : 'Tap a sector to zoom · Pinch with two fingers to zoom & pan'}
        </span>
        <span className="hidden sm:inline">
          {isFa ? (
            <>
              ناوبری صفحه‌کلید: کلیدهای <span className="font-en font-medium">Tab</span>، جهت‌نماها
              و <span className="font-en font-medium">Enter</span>
            </>
          ) : (
            <>
              Keyboard navigation: <span className="font-medium">Tab</span>, Arrow keys &amp;{' '}
              <span className="font-medium">Enter</span>
            </>
          )}
        </span>
        <span className="font-en text-[#7A736A]">
          SCA &amp; WCR Coffee Taster&apos;s Flavor Wheel v.2
        </span>
      </div>
    </section>
  );
}
