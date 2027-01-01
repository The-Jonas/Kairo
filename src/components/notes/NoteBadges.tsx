import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { TranslationDictionary } from "../../i18n/translations";
import { isLightHex } from "../element-toolbar/shared";
import { fitStickyNotes } from "./noteFit";
import { NOTE_COLORS, noteKind, type NoteEl, type NoteTag } from "./noteModel";
import { PAD_TITLE_H, padDims, padGeometry, registerPadFile, shadeHex } from "./padArt";

type Props = {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  viewport: { scrollX: number; scrollY: number; zoom: number };
  sceneTick: number;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/**
 * Animated Miro-style sticky note pad stack (SVG Bezier morphing between rest & hover peel states).
 * Uses requestAnimationFrame so the corner smoothly peels up on hover and relaxes when leaving.
 */
const AnimatedPadStack: React.FC<{
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  color: string;
  hovered: boolean;
  dragging: boolean;
  forceShow?: boolean;
  tags: NoteTag[];
  zoom: number;
}> = ({ id, left, top, width, height, color, hovered, dragging, forceShow = false, tags, zoom }) => {
  // -1 = flat while pulling a sheet off, 0 = gentle lifted rest, 1 = hover peel curl
  const [progress, setProgress] = useState(0);
  const progRef = useRef(0);

  useEffect(() => {
    const startVal = progRef.current;
    const targetVal = dragging ? -1 : hovered ? 1 : 0;
    if (Math.abs(targetVal - startVal) < 0.001) return;
    const duration = dragging ? 130 : 220;
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const raw = Math.min(1, (now - startTime) / duration);
      const val = lerp(startVal, targetVal, easeOutCubic(raw));
      progRef.current = val;
      setProgress(val);
      if (raw < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [hovered, dragging]);

  const t = Math.max(0, progress);
  const flat = Math.max(0, -progress);
  const W = 200;
  const H = Math.max(80, Math.round((height / Math.max(1, width)) * W));
  const padX = 8;
  const padB = 10;

  const baseDark = shadeHex(color, -0.22);
  const underTop = shadeHex(color, -0.36);
  const underMid = shadeHex(color, -0.14);
  const underBot = shadeHex(color, -0.02);
  const topHi = shadeHex(color, 0.14);
  const topMid = shadeHex(color, 0.03);
  const foldDark = shadeHex(color, -0.26);
  const foldLight = shadeHex(color, 0.05);

  // Rest (0) <-> Hover peel (1), then flattened toward a crisp flat sheet when dragging (flat: 0 -> 1)
  const leftX = lerp(lerp(-0.01 * W, -0.018 * W, t), 0, flat);
  const leftY = lerp(lerp(0.875 * H, 0.815 * H, t), 0.885 * H, flat);

  const rightEdgeY = lerp(lerp(0.7 * H, 0.65 * H, t), 0.885 * H, flat);
  const rightCtrlX = lerp(lerp(1.004 * W, W, t), W, flat);
  const rightCtrlY = lerp(lerp(0.77 * H, 0.65 * H, t), 0.885 * H, flat);
  const rightTipX = lerp(lerp(1.018 * W, W, t), W, flat);
  const rightTipY = lerp(lerp(0.805 * H, 0.65 * H, t), 0.885 * H, flat);

  const botC1X = lerp(lerp(0.84 * W, 0.78 * W, t), 0.67 * W, flat);
  const botC1Y = lerp(lerp(0.84 * H, 0.715 * H, t), 0.885 * H, flat);
  const botC2X = lerp(lerp(0.45 * W, 0.34 * W, t), 0.33 * W, flat);
  const botC2Y = lerp(lerp(0.875 * H, 0.805 * H, t), 0.885 * H, flat);

  const hingeX = lerp(0.68 * W, 0.54 * W, t);
  const hingeY = lerp(0.855 * H, 0.755 * H, t);

  // Top sheet path: flat while dragging, gentle upward sweep at rest, peeled curve on hover
  const topSheetPath = [
    `M 0 0`,
    `L ${W} 0`,
    `L ${W} ${rightEdgeY.toFixed(2)}`,
    `Q ${rightCtrlX.toFixed(2)} ${rightCtrlY.toFixed(2)} ${rightTipX.toFixed(2)} ${rightTipY.toFixed(2)}`,
    `C ${botC1X.toFixed(2)} ${botC1Y.toFixed(2)}, ${botC2X.toFixed(2)} ${botC2Y.toFixed(2)}, ${leftX.toFixed(2)} ${leftY.toFixed(2)}`,
    `Z`,
  ].join(" ");

  // Curled-back underside flap on the bottom-right (emerges smoothly as t goes 0 -> 1)
  const peakX = lerp(W, 0.955 * W, t);
  const peakY = lerp(0.805 * H, 0.5 * H, t);
  const curlFlapPath = [
    `M ${hingeX.toFixed(2)} ${hingeY.toFixed(2)}`,
    `Q ${lerp(0.86 * W, 0.77 * W, t).toFixed(2)} ${lerp(0.835 * H, 0.65 * H, t).toFixed(2)} ${peakX.toFixed(2)} ${peakY.toFixed(2)}`,
    `L ${W} ${rightTipY.toFixed(2)}`,
    `Q ${lerp(0.86 * W, 0.78 * W, t).toFixed(2)} ${lerp(0.84 * H, 0.72 * H, t).toFixed(2)} ${hingeX.toFixed(2)} ${hingeY.toFixed(2)}`,
    `Z`,
  ].join(" ");

  // Cutout mask/highlight on the front face right above the curl so the folded flap looks lifted from the sheet
  const gid = id.replace(/[^a-zA-Z0-9_-]/g, "");
  const scaleX = width / W;
  const scaleY = height / H;
  const showAnimatedSvg = forceShow || hovered || dragging || Math.abs(progress) > 0.005;

  if (!showAnimatedSvg && tags.length === 0) return null;

  return (
    <div
      className="kairo-pad-svg-overlay"
      style={{
        left: left - padX * scaleX,
        top,
        width: width + padX * 2 * scaleX,
        height: height + padB * scaleY,
      }}
    >
      {showAnimatedSvg && (
        <svg
          width="100%"
          height="100%"
          viewBox={`${-padX} 0 ${W + padX * 2} ${H + padB}`}
          preserveAspectRatio="none"
          style={{ display: "block", overflow: "visible" }}
        >
          <defs>
            <filter id={`sh-${gid}`} x="-12%" y="-10%" width="124%" height="130%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#0f172a" floodOpacity="0.18" />
            </filter>
            <linearGradient id={`under-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={underTop} />
              <stop offset="48%" stopColor={underMid} />
              <stop offset="100%" stopColor={underBot} />
            </linearGradient>
            <linearGradient id={`top-${gid}`} x1="0" y1="0" x2="0.85" y2="1">
              <stop offset="0%" stopColor={color} />
              <stop offset="55%" stopColor={topMid} />
              <stop offset="100%" stopColor={topHi} />
            </linearGradient>
            <linearGradient id={`fold-${gid}`} x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor={foldLight} />
              <stop offset="58%" stopColor={foldDark} />
              <stop offset="100%" stopColor={underTop} />
            </linearGradient>
          </defs>

          {/* Clean white card interior backing covering the rest-state SVG flare on both sides while animating */}
          <rect x={-padX} y={-1} width={W + padX * 2} height={H + padB} fill="#ffffff" />

          {/* Base stack & deep shadow */}
          <g filter={`url(#sh-${gid})`}>
            {/* Thick bottom stack block */}
            <rect x="0" y={H * 0.88} width={W} height={H * 0.12} fill={baseDark} />
            {/* Next sheet underneath with cast shadow under the lifted top sheet */}
            <rect
              x="0"
              y={H * 0.48}
              width={W}
              height={H * 0.415}
              fill={`url(#under-${gid})`}
            />
          </g>

          {/* Top sticky sheet (solid flat fill while pulling off, subtle sheen when curled) */}
          <path d={topSheetPath} fill={flat > 0.85 ? color : `url(#top-${gid})`} />

          {/* Subtle underside peel flap (smoothly unfolds from t=0 to t=1) */}
          {t > 0.01 && (
            <path
              d={curlFlapPath}
              fill={`url(#fold-${gid})`}
              opacity={Math.min(1, t * 1.15)}
            />
          )}
        </svg>
      )}

      {tags.length > 0 && (
        <div
          className="kairo-pad-tags"
          style={{
            left: padX * scaleX + Math.max(4, 7 * zoom),
            bottom: padB * scaleY + Math.max(8, 16 * zoom),
            fontSize: Math.max(8, 11 * zoom),
          }}
        >
          {tags.map((g, i) => (
            <span
              key={`${g.text}-${i}`}
              className="kairo-note-chip"
              style={{
                background: g.color,
                color: isLightHex(g.color) ? "#0f172a" : "#fff",
              }}
            >
              {g.text}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * Editable Miro-style header title on a sticky note pad.
 * Clicking opens a blue-bordered rounded inline textarea that wraps text and grows/shrinks
 * the white card height dynamically in real time.
 */
const PadTitleEditor: React.FC<{
  pad: NoteEl;
  api: ExcalidrawImperativeAPI;
  left: number;
  top: number;
  width: number;
  zoom: number;
  placeholder: string;
  onEditingChange: (editing: boolean) => void;
  onLayoutChange: () => void;
}> = ({ pad, api, left, top, width, zoom, placeholder, onEditingChange, onLayoutChange }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(pad.customData?.title ?? "");
  const taRef = useRef<HTMLTextAreaElement>(null);

  const savedTitle = pad.customData?.title ?? "";
  useEffect(() => {
    if (!editing) setDraft(savedTitle);
  }, [savedTitle, editing]);

  const geom = padGeometry(pad);
  const { size, shape, scaleX, scaleY, titleScale } = geom;
  const color = pad.customData?.color ?? NOTE_COLORS[0];
  const baseFontSize = size === "S" ? 19 : size === "L" ? 28 : 23;
  const minTitleH = shape === "rect" ? 72 : PAD_TITLE_H;

  const syncPadTitle = (nextText: string, scrollHeightPx: number, commitUndo: boolean) => {
    const neededH = Math.max(
      minTitleH,
      Math.ceil(scrollHeightPx / Math.max(0.1, zoom * scaleY)) + 26
    );
    const dims = padDims(size, shape, neededH);
    // Only regenerate & swap the Excalidraw SVG file on commit (blur), never mid-keystroke,
    // so Excalidraw never flashes a loading placeholder icon while typing.
    const fileId = commitUndo
      ? registerPadFile(api, color, size, shape, neededH)
      : pad.fileId;
    api.updateScene({
      elements: api.getSceneElements().map((el) =>
        el.id === pad.id
          ? {
              ...el,
              width: dims.w * scaleX,
              height: dims.h * scaleY,
              fileId,
              customData: {
                ...(el as unknown as NoteEl).customData,
                title: nextText,
                titleH: neededH,
              },
              version: el.version + 1,
              versionNonce: Math.floor(Math.random() * 2e9),
            }
          : el
      ) as never,
      captureUpdate: commitUndo ? CaptureUpdateAction.IMMEDIATELY : CaptureUpdateAction.NEVER,
    });
    onLayoutChange();
  };

  useEffect(() => {
    if (!editing || !taRef.current) return;
    const ta = taRef.current;
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  }, [editing]);

  return (
    <div
      className={`kairo-pad-title-wrap ${editing ? "editing" : ""}`}
      style={{
        left,
        top,
        width,
        fontSize: `${baseFontSize * titleScale * zoom}px`,
        borderRadius: `${Math.max(5, 8 * titleScale * zoom)}px`,
        padding: `${Math.max(2, 5 * titleScale * zoom)}px ${Math.max(4, 8 * titleScale * zoom)}px`,
      }}
      onPointerDown={(e) => {
        if (pad.locked) return;
        e.stopPropagation();
        if (!editing) {
          e.preventDefault();
          setEditing(true);
          onEditingChange(true);
        }
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      {editing ? (
        <textarea
          ref={taRef}
          className="kairo-pad-title-input"
          rows={1}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => {
            const val = e.target.value;
            setDraft(val);
            e.target.style.height = "0px";
            e.target.style.height = `${e.target.scrollHeight}px`;
            syncPadTitle(val, e.target.scrollHeight, false);
          }}
          onBlur={(e) => {
            setEditing(false);
            e.target.style.height = "0px";
            e.target.style.height = `${e.target.scrollHeight}px`;
            syncPadTitle(draft, e.target.scrollHeight, true);
            onEditingChange(false);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Escape") {
              e.preventDefault();
              (e.target as HTMLTextAreaElement).blur();
            }
          }}
        />
      ) : (
        <div className="kairo-pad-title-text">
          {savedTitle || <span style={{ opacity: 0.4 }}>{placeholder}</span>}
        </div>
      )}
    </div>
  );
};

/**
 * Renders:
 * 1) Miro-style animated corner-curl hover overlay + tag pills on sticky note pads.
 * 2) Author / tag chips (bottom-left) and emoji reactions (below) on sticky notes.
 * 3) Live keystroke & focus auto-shrink for sticky note text while typing.
 */
export const NoteBadges: React.FC<Props> = ({ t, api, viewport, sceneTick }) => {
  void sceneTick;
  const [hoveredPadId, setHoveredPadId] = useState<string | null>(null);
  const [draggingPadId, setDraggingPadId] = useState<string | null>(null);
  const [liveCardPadId, setLiveCardPadId] = useState<string | null>(null);
  const [, bumpPadLayout] = useState(0);
  const settleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onPadDrag = (e: Event) => {
      const detail = (e as CustomEvent<{ padId: string | null }>).detail;
      setDraggingPadId(detail?.padId ?? null);
    };
    window.addEventListener("kairo-pad-drag", onPadDrag);
    return () => window.removeEventListener("kairo-pad-drag", onPadDrag);
  }, []);

  // Auto-migrate any legacy pad (missing inline title or using older card-only SVG before -v5)
  useEffect(() => {
    if (!api) return;
    const els = api.getSceneElements() as unknown as NoteEl[];
    const legacyPads = els.filter(
      (e) =>
        !e.isDeleted &&
        noteKind(e) === "pad" &&
        (typeof e.customData?.title !== "string" || !e.fileId?.endsWith("-v5"))
    );
    if (legacyPads.length === 0) return;

    const removeIds = new Set<string>();
    const patchByPadId = new Map<string, { title: string; titleH: number }>();
    for (const pad of legacyPads) {
      const shape = pad.customData?.shape ?? "square";
      const defaultTitleH = shape === "rect" ? 74 : PAD_TITLE_H;
      const titleH = pad.customData?.titleH ?? defaultTitleH;
      if (typeof pad.customData?.title === "string") {
        patchByPadId.set(pad.id, { title: pad.customData.title, titleH });
        continue;
      }
      const gids = pad.groupIds ?? [];
      const titleEl = els.find(
        (e) =>
          !e.isDeleted &&
          e.id !== pad.id &&
          e.type === "text" &&
          gids.length > 0 &&
          e.groupIds?.some((g) => gids.includes(g))
      );
      if (titleEl) {
        removeIds.add(titleEl.id);
        patchByPadId.set(pad.id, {
          title: (titleEl.originalText ?? titleEl.text ?? t.sticky.padTitle).replace(/\n+/g, " "),
          titleH,
        });
      } else {
        patchByPadId.set(pad.id, {
          title: t.sticky.padTitle.replace(/\n+/g, " "),
          titleH,
        });
      }
    }

    api.updateScene({
      elements: els
        .filter((e) => !removeIds.has(e.id))
        .map((e) => {
          const next = patchByPadId.get(e.id);
          if (!next) return e;
          const shape = e.customData?.shape ?? "square";
          const size = e.customData?.size ?? "M";
          const color = e.customData?.color ?? NOTE_COLORS[0];
          return {
            ...e,
            groupIds: [],
            fileId: registerPadFile(api, color, size, shape, next.titleH),
            customData: { ...e.customData, title: next.title, titleH: next.titleH },
            version: e.version + 1,
            versionNonce: Math.floor(Math.random() * 2e9),
          };
        }) as never,
      captureUpdate: CaptureUpdateAction.NEVER,
    });
  }, [api, sceneTick, t.sticky.padTitle]);

  // Live WYSIWYG auto-fit when entering edit mode AND on every keystroke inside Excalidraw's textarea
  useEffect(() => {
    if (!api) return;
    const isWysiwyg = (el: EventTarget | null): el is HTMLTextAreaElement =>
      Boolean(
        el &&
          (el as HTMLElement).tagName === "TEXTAREA" &&
          (el as HTMLElement).classList.contains("excalidraw-wysiwyg")
      );

    const onInput = (e: Event) => {
      if (isWysiwyg(e.target)) {
        fitStickyNotes(api, e.target.value);
      }
    };
    const onFocusIn = (e: Event) => {
      if (isWysiwyg(e.target)) {
        const ta = e.target;
        fitStickyNotes(api, ta.value);
        requestAnimationFrame(() => fitStickyNotes(api, ta.value));
      }
    };
    document.addEventListener("input", onInput, true);
    document.addEventListener("focusin", onFocusIn, true);
    return () => {
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("focusin", onFocusIn, true);
    };
  }, [api]);

  // Track mouse hover over any sticky pad stack so we trigger the smooth Miro peel-corner animation
  useEffect(() => {
    if (!api) return;
    const onMove = (e: PointerEvent) => {
      const els = api.getSceneElements() as unknown as NoteEl[];
      const pads = els.filter((el) => !el.isDeleted && !el.locked && noteKind(el) === "pad");
      if (pads.length === 0) {
        setHoveredPadId((prev) => (prev ? null : prev));
        return;
      }
      const st = api.getAppState();
      if (st.activeTool.type !== "selection") {
        setHoveredPadId((prev) => (prev ? null : prev));
        return;
      }
      // If any mouse button is held (e.g. dragging a sticky note over the pad), never curl the pad on top of it
      if (e.buttons !== 0) {
        setHoveredPadId((prev) => (prev ? null : prev));
        return;
      }
      const z = st.zoom.value;
      const sx = (e.clientX - st.offsetLeft) / z - st.scrollX;
      const sy = (e.clientY - st.offsetTop) / z - st.scrollY;
      let hit: string | null = null;
      for (let i = pads.length - 1; i >= 0; i--) {
        const pad = pads[i];
        const g = padGeometry(pad);
        if (
          sx >= g.stackX &&
          sx <= g.stackX + g.stackW &&
          sy >= g.stackY &&
          sy <= g.stackY + g.stackH
        ) {
          // Don't hover-curl if a higher z-order Excalidraw element covers this pad's stack
          const padIdx = els.indexOf(pad);
          const coveredByHigher = els.slice(padIdx + 1).some((other) => {
            if (other.isDeleted || other.containerId) return false;
            return (
              other.x < g.stackX + g.stackW &&
              other.x + other.width > g.stackX &&
              other.y < g.stackY + g.stackH &&
              other.y + other.height > g.stackY
            );
          });
          if (!coveredByHigher) {
            hit = pad.id;
          }
          break;
        }
      }
      setHoveredPadId((prev) => (prev === hit ? prev : hit));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [api]);

  if (!api) return null;
  const st = api.getAppState();
  const z = viewport.zoom;
  const scrollX = viewport.scrollX;
  const scrollY = viewport.scrollY;
  const offsetLeft = st.offsetLeft ?? 0;
  const offsetTop = st.offsetTop ?? 0;
  const allEls = api.getSceneElements() as unknown as NoteEl[];

  const pads = allEls.filter((e) => !e.isDeleted && noteKind(e) === "pad");
  const notes = allEls.filter(
    (e) =>
      !e.isDeleted &&
      noteKind(e) === "sticky" &&
      (e.customData?.author ||
        e.customData?.tags?.length ||
        Object.keys(e.customData?.reactions ?? {}).length)
  );

  const dropReaction = (n: NoteEl, emoji: string) => {
    const r = { ...(n.customData?.reactions ?? {}) };
    if ((r[emoji] ?? 0) > 1) r[emoji]--;
    else delete r[emoji];
    api.updateScene({
      elements: api.getSceneElements().map((e) =>
        e.id === n.id
          ? { ...e, customData: { ...n.customData, reactions: r }, version: e.version + 1 }
          : e
      ) as never,
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  const left = (x: number) => offsetLeft + (x + scrollX) * z;
  const top = (y: number) => offsetTop + (y + scrollY) * z;

  const excalidrawRoot = document.querySelector<HTMLElement>(".kairo-canvas-host .excalidraw");
  const padOverlays = (
    <>
      {pads.map((pad) => {
        const g = padGeometry(pad);
        const color = pad.customData?.color ?? NOTE_COLORS[0];
        const tags = pad.customData?.tags ?? [];
        const hasInlineTitle = typeof pad.customData?.title === "string";
        const padIdx = allEls.indexOf(pad);
        const stackCovered = allEls.slice(padIdx + 1).some((other) => {
          if (other.isDeleted || other.containerId) return false;
          return (
            other.x < g.stackX + g.stackW &&
            other.x + other.width > g.stackX &&
            other.y < g.stackY + g.stackH &&
            other.y + other.height > g.stackY
          );
        });

        const isLiveCard = liveCardPadId === pad.id;
        const cardX = pad.x + 24 * g.scaleX;
        const cardY = pad.y + 24 * g.scaleY;
        const cardW = pad.width - 48 * g.scaleX;
        const cardH = pad.height - 48 * g.scaleY;

        return (
          <React.Fragment key={`pad-ov-${pad.id}`}>
            {isLiveCard && (
              <div
                className="kairo-pad-live-card"
                style={{
                  left: left(cardX),
                  top: top(cardY),
                  width: cardW * z,
                  height: cardH * z,
                  borderRadius: `${18 * g.titleScale * z}px`,
                }}
              />
            )}
            {hasInlineTitle && (
              <PadTitleEditor
                pad={pad}
                api={api}
                left={left(g.titleX)}
                top={top(g.titleY)}
                width={g.titleW * z}
                zoom={z}
                placeholder={t.sticky.padTitle.replace(/\n+/g, " ")}
                onLayoutChange={() => bumpPadLayout((n) => n + 1)}
                onEditingChange={(ed) => {
                  if (settleTimerRef.current) {
                    window.clearTimeout(settleTimerRef.current);
                    settleTimerRef.current = null;
                  }
                  if (ed) {
                    setLiveCardPadId(pad.id);
                  } else {
                    settleTimerRef.current = window.setTimeout(() => {
                      setLiveCardPadId((cur) => (cur === pad.id ? null : cur));
                    }, 220);
                  }
                }}
              />
            )}
            <AnimatedPadStack
              id={pad.id}
              left={left(g.stackX)}
              top={top(g.stackY)}
              width={g.stackW * z}
              height={g.stackH * z}
              color={color}
              hovered={!stackCovered && hoveredPadId === pad.id}
              dragging={draggingPadId === pad.id}
              forceShow={isLiveCard}
              tags={tags}
              zoom={z * g.titleScale}
            />
          </React.Fragment>
        );
      })}
    </>
  );

  return (
    <>
      {excalidrawRoot ? createPortal(padOverlays, excalidrawRoot) : padOverlays}

      {/* Sticky Note badges (author, tags, reactions) */}
      {notes.map((n) => {
        const d = n.customData!;
        const reactions = Object.entries(d.reactions ?? {});
        return (
          <React.Fragment key={n.id}>
            {(d.author || d.tags?.length) && (
              <div
                className="kairo-note-chips"
                style={{
                  left: left(n.x) + 8 * z,
                  top: top(n.y) + (n.height - 8) * z,
                  maxWidth: (n.width - 16) * z,
                  fontSize: Math.max(8, 11 * z),
                }}
              >
                {d.author && (
                  <span className="kairo-note-chip kairo-note-author">
                    {t.comments.authorDefault}
                  </span>
                )}
                {d.tags?.map((g, i) => (
                  <span
                    key={i}
                    className="kairo-note-chip"
                    style={{
                      background: g.color,
                      color: isLightHex(g.color) ? "#0f172a" : "#fff",
                    }}
                  >
                    {g.text}
                  </span>
                ))}
              </div>
            )}
            {reactions.length > 0 && (
              <div
                className="kairo-note-reactions"
                style={{
                  left: left(n.x),
                  top: top(n.y) + (n.height + 6) * z,
                  fontSize: Math.max(9, 12 * z),
                }}
              >
                {reactions.map(([emoji, count]) => (
                  <button
                    key={emoji}
                    type="button"
                    className="kairo-note-reaction"
                    onClick={() => dropReaction(n, emoji)}
                  >
                    {emoji} {count}
                  </button>
                ))}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
};
