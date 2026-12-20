import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Maximize,
  Minimize,
  X,
} from "lucide-react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { TranslationDictionary } from "../../i18n/translations";
import { animateCameraToSlide, getOrderedSlides, type SlideFrameEl } from "./slideModel";

interface PresentationOverlayProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  initialIndex: number;
  onExit: () => void;
}

export const PresentationOverlay: React.FC<PresentationOverlayProps> = ({
  t,
  api,
  initialIndex,
  onExit,
}) => {
  const [slides] = useState<SlideFrameEl[]>(() =>
    api ? getOrderedSlides(api.getSceneElements() as unknown as SlideFrameEl[]) : []
  );
  const [currentIdx, setCurrentIdx] = useState(() =>
    Math.max(0, Math.min(initialIndex, Math.max(0, slides.length - 1)))
  );
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [laserOn, setLaserOn] = useState(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const trailRef = useRef<{ x: number; y: number; ts: number }[]>([]);
  const [, bumpTrail] = useState(0);

  const goTo = useCallback(
    (idx: number, durationMs = 460) => {
      if (!api || slides.length === 0) return;
      const clamped = Math.max(0, Math.min(slides.length - 1, idx));
      setCurrentIdx(clamped);
      const slide = slides[clamped];
      api.updateScene({ appState: { selectedElementIds: {} } });
      animateCameraToSlide(api, slide, { padX: 0, padY: 0, durationMs });
    },
    [api, slides]
  );

  // Glide to initial slide on mount & refit on window resize
  useEffect(() => {
    goTo(currentIdx, 360);
    const onResize = () => goTo(currentIdx, 0);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard navigation (← / → / Space / Enter / F / Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        onExit();
      } else if (
        e.key === "ArrowRight" ||
        e.key === "PageDown" ||
        e.key === " " ||
        e.key === "Enter"
      ) {
        e.preventDefault();
        goTo(currentIdx + 1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp" || e.key === "Backspace") {
        e.preventDefault();
        goTo(currentIdx - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        goTo(0);
      } else if (e.key === "End") {
        e.preventDefault();
        goTo(slides.length - 1);
      } else if (e.key.toLowerCase() === "l") {
        e.preventDefault();
        setLaserOn((v) => !v);
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [currentIdx, goTo, onExit, slides.length]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Optional Laser Pointer trail
  useEffect(() => {
    if (!laserOn) {
      setLaserPos(null);
      trailRef.current = [];
      return;
    }
    const onMove = (e: PointerEvent) => {
      const now = performance.now();
      setLaserPos({ x: e.clientX, y: e.clientY });
      trailRef.current.push({ x: e.clientX, y: e.clientY, ts: now });
      trailRef.current = trailRef.current.filter((p) => now - p.ts < 320);
      bumpTrail((n) => n + 1);
    };
    const timer = window.setInterval(() => {
      const now = performance.now();
      if (trailRef.current.length > 0) {
        trailRef.current = trailRef.current.filter((p) => now - p.ts < 320);
        bumpTrail((n) => n + 1);
      }
    }, 30);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.clearInterval(timer);
    };
  }, [laserOn]);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  const currentSlide = slides[currentIdx];
  const progressPct = slides.length > 1 ? ((currentIdx + 1) / slides.length) * 100 : 100;
  const trailPts = trailRef.current;

  return (
    <>
      {/* Transparent click-blocker / presentation shield so accidental edits don't happen */}
      <div
        className={`kairo-present-shield ${laserOn ? "laser-active" : ""}`}
        onClick={(e) => {
          // Click on right 70% advances, left 30% goes back
          if (e.clientX < window.innerWidth * 0.25) {
            goTo(currentIdx - 1);
          } else {
            goTo(currentIdx + 1);
          }
        }}
      />

      {/* Laser pointer glow + fading SVG trail */}
      {laserOn && (
        <svg className="kairo-laser-svg" aria-hidden="true">
          {trailPts.length > 1 && (
            <polyline
              fill="none"
              stroke="#ef4444"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.55"
              points={trailPts.map((p) => `${p.x},${p.y}`).join(" ")}
            />
          )}
          {laserPos && (
            <>
              <circle cx={laserPos.x} cy={laserPos.y} r="10" fill="rgba(239, 68, 68, 0.32)" />
              <circle cx={laserPos.x} cy={laserPos.y} r="4.5" fill="#ef4444" />
            </>
          )}
        </svg>
      )}

      {/* Floating Bottom Presentation HUD */}
      <div
        className="kairo-present-hud"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="kairo-present-progress">
          <div className="kairo-present-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="kairo-present-controls">
          <button
            type="button"
            className="kairo-icon-btn"
            disabled={currentIdx <= 0}
            onClick={() => goTo(currentIdx - 1)}
            title={t.slides.prevSlide}
          >
            <ChevronLeft size={16} />
          </button>

          <div className="kairo-present-label">
            <span className="kairo-present-counter">
              {currentIdx + 1} / {slides.length}
            </span>
            <span className="kairo-present-name">
              {currentSlide?.name || `${t.slides.slidePrefix} ${currentIdx + 1}`}
            </span>
          </div>

          <button
            type="button"
            className="kairo-icon-btn"
            disabled={currentIdx >= slides.length - 1}
            onClick={() => goTo(currentIdx + 1)}
            title={t.slides.nextSlide}
          >
            <ChevronRight size={16} />
          </button>

          <div className="kairo-topbar-sep" />

          <button
            type="button"
            className={`kairo-icon-btn ${laserOn ? "active" : ""}`}
            onClick={() => setLaserOn((v) => !v)}
            title={`${t.slides.laser} (L)`}
          >
            <Crosshair size={15} />
          </button>

          <button
            type="button"
            className="kairo-icon-btn"
            onClick={toggleFullscreen}
            title={`${t.slides.fullscreen} (F)`}
          >
            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
          </button>

          <button
            type="button"
            className="kairo-present-exit-btn"
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
              }
              onExit();
            }}
            title={`${t.slides.exit} (Esc)`}
          >
            <X size={14} />
            <span>{t.slides.exit}</span>
          </button>
        </div>
      </div>
    </>
  );
};
