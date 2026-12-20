import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Pencil,
  Play,
  Plus,
  Presentation,
  Trash2,
  X,
} from "lucide-react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { KairoRichText } from "../../types/kairo";
import type { TranslationDictionary } from "../../i18n/translations";
import {
  animateCameraToSlide,
  createNextSlideFrame,
  deleteSlideFrame,
  getOrderedSlides,
  getSlidePreviewData,
  renameSlideFrame,
  reorderSlides,
  type SlideFrameEl,
} from "./slideModel";

interface SlidesPanelProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  richTexts: KairoRichText[];
  backgroundColor: string;
  sceneTick: number;
  activeSlideId: string | null;
  onSelectSlideId: (id: string | null) => void;
  onStartPresentation: (startIndex: number) => void;
  onClose: () => void;
}

export const SlidesPanel: React.FC<SlidesPanelProps> = ({
  t,
  api,
  richTexts,
  backgroundColor,
  sceneTick,
  activeSlideId,
  onSelectSlideId,
  onStartPresentation,
  onClose,
}) => {
  void sceneTick;
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [, bumpLive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep slide thumbnails live when drawing strokes, pasting images, or dropping stickers
  useEffect(() => {
    if (!api) return;
    let lastSig = "";
    const check = () => {
      const els = api.getSceneElements() as unknown as SlideFrameEl[];
      const sig = els
        .filter((e) => !e.isDeleted)
        .map((e) => `${e.id}:${e.version}`)
        .join("|");
      if (sig !== lastSig) {
        lastSig = sig;
        bumpLive((n) => n + 1);
      }
    };
    const timer = window.setInterval(check, 260);
    return () => window.clearInterval(timer);
  }, [api]);

  const allEls = api ? (api.getSceneElements() as unknown as SlideFrameEl[]) : [];
  const allFiles = api
    ? (api.getFiles() as unknown as Record<string, { dataURL?: string }>)
    : {};
  const slides = getOrderedSlides(allEls);

  const handleAddSlide = () => {
    if (!api) return;
    const created = createNextSlideFrame(api, slides, t.slides.slidePrefix);
    onSelectSlideId(created.id);
    animateCameraToSlide(api, created, { padX: 160, padY: 96, durationMs: 420 });
  };

  const handleFocusSlide = (slide: SlideFrameEl) => {
    if (!api) return;
    onSelectSlideId(slide.id);
    api.updateScene({ appState: { selectedElementIds: { [slide.id]: true } } });
    animateCameraToSlide(api, slide, { padX: 160, padY: 96, durationMs: 380 });
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    if (!api) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= slides.length) return;
    const ids = slides.map((s) => s.id);
    const [moved] = ids.splice(idx, 1);
    ids.splice(targetIdx, 0, moved);
    reorderSlides(api, ids);
  };

  const startRename = (slide: SlideFrameEl, idx: number) => {
    setRenamingId(slide.id);
    setRenameDraft(slide.name || `${t.slides.slidePrefix} ${idx + 1}`);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  };

  const commitRename = () => {
    if (!api || !renamingId) return;
    renameSlideFrame(api, renamingId, renameDraft);
    setRenamingId(null);
  };

  const activeIdx = Math.max(
    0,
    slides.findIndex((s) => s.id === activeSlideId)
  );

  return (
    <aside
      className="kairo-slides-panel"
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="kairo-slides-header">
        <div className="kairo-slides-title-group">
          <Presentation size={16} style={{ color: "var(--kairo-primary)" }} />
          <span>{t.slides.title}</span>
          <span className="kairo-slides-count">{slides.length}</span>
        </div>
        <button
          type="button"
          className="kairo-icon-btn"
          style={{ width: 28, height: 28 }}
          onClick={onClose}
          title={t.slides.close}
        >
          <X size={15} />
        </button>
      </div>

      <div className="kairo-slides-actions">
        <button
          type="button"
          className="kairo-btn-primary kairo-slides-present-btn"
          disabled={slides.length === 0}
          onClick={() => onStartPresentation(activeIdx)}
        >
          <Play size={14} fill="currentColor" />
          <span>{t.slides.present}</span>
        </button>
        <button
          type="button"
          className="kairo-slides-add-btn"
          onClick={handleAddSlide}
          title={t.slides.addSlideHint}
        >
          <Plus size={15} />
          <span>{t.slides.newSlide}</span>
        </button>
      </div>

      <div className="kairo-slides-list">
        {slides.length === 0 ? (
          <div className="kairo-slides-empty">
            <Presentation size={28} style={{ opacity: 0.35 }} />
            <div className="kairo-slides-empty-title">{t.slides.emptyTitle}</div>
            <div className="kairo-slides-empty-desc">{t.slides.emptyDesc}</div>
          </div>
        ) : (
          slides.map((slide, idx) => {
            const isActive = slide.id === activeSlideId;
            const isRenaming = slide.id === renamingId;
            const preview = getSlidePreviewData(slide, allEls, richTexts, backgroundColor, allFiles);
            const W = 216;
            const H = 122;
            const scale = Math.min(W / Math.max(1, slide.width), H / Math.max(1, slide.height));
            const offX = (W - slide.width * scale) / 2;
            const offY = (H - slide.height * scale) / 2;

            return (
              <div
                key={slide.id}
                className={`kairo-slide-card ${isActive ? "active" : ""}`}
                onClick={() => {
                  if (!isRenaming) handleFocusSlide(slide);
                }}
              >
                <div className="kairo-slide-thumb" style={{ backgroundColor: preview.bgColor }}>
                  <span className="kairo-slide-num">{idx + 1}</span>
                  <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
                    <defs>
                      <clipPath id={`slide-clip-${slide.id}`}>
                        <rect
                          x={offX}
                          y={offY}
                          width={slide.width * scale}
                          height={slide.height * scale}
                        />
                      </clipPath>
                    </defs>
                    <g clipPath={`url(#slide-clip-${slide.id})`}>
                      {preview.items.slice(0, 120).map((it, ii) => {
                        if (it.kind === "path") {
                          return (
                            <polyline
                              key={`p-${ii}`}
                              fill="none"
                              stroke={it.stroke}
                              strokeOpacity={it.opacity}
                              strokeWidth={Math.max(1, it.strokeWidth * scale * 1.8)}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={it.points
                                .map(
                                  ([px, py]) =>
                                    `${(offX + px * scale).toFixed(1)},${(offY + py * scale).toFixed(1)}`
                                )
                                .join(" ")}
                            />
                          );
                        }
                        const x = offX + it.x * scale;
                        const y = offY + it.y * scale;
                        const w = Math.max(3, it.w * scale);
                        const h = Math.max(3, it.h * scale);
                        const cx = x + w / 2;
                        const cy = y + h / 2;
                        const rot = it.angleDeg ? `rotate(${it.angleDeg.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})` : undefined;

                        if (it.kind === "image") {
                          return (
                            <image
                              key={`i-${ii}`}
                              href={it.href}
                              x={x}
                              y={y}
                              width={w}
                              height={h}
                              opacity={it.opacity}
                              transform={rot}
                              preserveAspectRatio="none"
                            />
                          );
                        }

                        if (it.kind === "text") {
                          const fs = Math.max(4.5, it.fontSize * scale);
                          const txX = it.align === "middle" ? cx : it.align === "end" ? x + w : x;
                          return (
                            <text
                              key={`t-${ii}`}
                              x={txX}
                              y={y + fs * 0.9}
                              fill={it.color}
                              opacity={it.opacity}
                              fontSize={fs}
                              textAnchor={it.align}
                              fontFamily="Inter, sans-serif"
                              fontWeight="600"
                              transform={rot}
                            >
                              {it.lines.map((line, li) => (
                                <tspan key={li} x={txX} dy={li === 0 ? 0 : fs * 1.2}>
                                  {line}
                                </tspan>
                              ))}
                            </text>
                          );
                        }

                        if (it.shape === "ellipse") {
                          return (
                            <ellipse
                              key={`s-${ii}`}
                              cx={cx}
                              cy={cy}
                              rx={w / 2}
                              ry={h / 2}
                              fill={it.fill === "transparent" ? "none" : it.fill}
                              stroke={it.stroke === "transparent" ? "none" : it.stroke}
                              strokeWidth={Math.max(0.6, it.strokeWidth * scale)}
                              opacity={it.opacity}
                              transform={rot}
                            />
                          );
                        }

                        if (it.shape === "diamond") {
                          const pts = `${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}`;
                          return (
                            <polygon
                              key={`s-${ii}`}
                              points={pts}
                              fill={it.fill === "transparent" ? "none" : it.fill}
                              stroke={it.stroke === "transparent" ? "none" : it.stroke}
                              strokeWidth={Math.max(0.6, it.strokeWidth * scale)}
                              opacity={it.opacity}
                              transform={rot}
                            />
                          );
                        }

                        return (
                          <rect
                            key={`s-${ii}`}
                            x={x}
                            y={y}
                            width={w}
                            height={h}
                            rx={Math.min(4, it.round * scale * 2)}
                            fill={it.fill === "transparent" ? "none" : it.fill}
                            stroke={it.stroke === "transparent" ? "none" : it.stroke}
                            strokeWidth={Math.max(0.6, it.strokeWidth * scale)}
                            opacity={it.opacity}
                            transform={rot}
                          />
                        );
                      })}
                    </g>
                  </svg>
                </div>

                <div className="kairo-slide-footer">
                  {isRenaming ? (
                    <input
                      ref={inputRef}
                      className="kairo-board-rename-input"
                      value={renameDraft}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === "Enter") commitRename();
                        if (e.key === "Escape") setRenamingId(null);
                      }}
                    />
                  ) : (
                    <span
                      className="kairo-slide-name"
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        startRename(slide, idx);
                      }}
                      title={slide.name || `${t.slides.slidePrefix} ${idx + 1}`}
                    >
                      {slide.name || `${t.slides.slidePrefix} ${idx + 1}`}
                    </span>
                  )}

                  <div className="kairo-slide-card-btns" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="kairo-boards-act-btn"
                      disabled={idx === 0}
                      onClick={() => handleMove(idx, -1)}
                      title={t.slides.moveUp}
                    >
                      <ChevronUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="kairo-boards-act-btn"
                      disabled={idx === slides.length - 1}
                      onClick={() => handleMove(idx, 1)}
                      title={t.slides.moveDown}
                    >
                      <ChevronDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="kairo-boards-act-btn"
                      onClick={() => startRename(slide, idx)}
                      title={t.slides.rename}
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      type="button"
                      className="kairo-boards-act-btn danger"
                      onClick={() => {
                        if (!api) return;
                        deleteSlideFrame(api, slide.id);
                        if (activeSlideId === slide.id) onSelectSlideId(null);
                      }}
                      title={t.slides.delete}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
