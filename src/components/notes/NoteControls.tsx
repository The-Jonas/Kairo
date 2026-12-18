import React, { useState } from "react";
import { CaptureUpdateAction, FONT_FAMILY } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  AlignCenter,
  AlignEndHorizontal,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignVerticalJustifyCenter,
  Bold,
  Check,
  ChevronDown,
  Link2,
  List,
  ListOrdered,
  MessageCircle,
  Plus,
  Smile,
  Strikethrough,
  Tag,
  Underline,
  UserRound,
} from "lucide-react";
import type { TranslationDictionary } from "../../i18n/translations";
import { isLightHex } from "../element-toolbar/shared";
import {
  currentList,
  hasMark,
  textPatch,
  toggleList,
  toggleMark,
  type ListMode,
  type MarkKind,
} from "./noteFormat";
import { padDims, registerPadFile } from "./padArt";
import {
  NOTE_COLORS,
  loadCustomNoteColors,
  noteDimensions,
  noteTextColor,
  saveCustomNoteColors,
  type NoteEl,
  type NoteShape,
  type NoteSize,
} from "./noteModel";

type Props = {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI;
  kind: "sticky" | "pad";
  targets: NoteEl[];
  onAddComment: (sceneX: number, sceneY: number) => void;
};

type Pop =
  | "shape"
  | "fontSize"
  | "color"
  | "format"
  | "align"
  | "list"
  | "size"
  | "tag"
  | "emoji"
  | null;
type TextEl = NoteEl & { verticalAlign?: string };

const TAG_COLORS = [
  "#f87171",
  "#fb923c",
  "#facc15",
  "#4ade80",
  "#60a5fa",
  "#a78bfa",
  "#f472b6",
  "#475569",
];
const EMOJIS = [
  "👍", "👎", "❤️", "😂", "🎉", "🔥",
  "👏", "🤔", "😮", "😢", "✅", "❌",
  "⭐", "💡", "🚀", "👀", "🙏", "💯",
];
const FONT_SIZES = [12, 14, 18, 24, 36, 48, 64] as const;

/** Floating Miro-style bar for a selected sticky note or pad. */
export const NoteControls: React.FC<Props> = ({ t, api, kind, targets, onAddComment }) => {
  const [pop, setPop] = useState<Pop>(null);
  const [tagText, setTagText] = useState("");
  const [tagColor, setTagColor] = useState(TAG_COLORS[0]);
  const [customColors, setCustomColors] = useState<string[]>(() => loadCustomNoteColors());
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [customHex, setCustomHex] = useState("#a9aea2");

  const first = targets[0];
  const isSticky = kind === "sticky";
  const ids = new Set(targets.map((n) => n.id));
  const textIds = new Set(
    targets.flatMap((n) => n.boundElements?.filter((b) => b.type === "text").map((b) => b.id) ?? [])
  );
  const scene = () => api.getSceneElements() as unknown as NoteEl[];
  const textEl = scene().find((e) => textIds.has(e.id)) as TextEl | undefined;
  const raw = textEl?.originalText ?? textEl?.text ?? "";

  const patch = (fn: (el: NoteEl) => Partial<TextEl>, forText = false) => {
    api.updateScene({
      elements: scene().map((el) => {
        const hit = forText ? textIds.has(el.id) : ids.has(el.id);
        return hit
          ? {
              ...el,
              ...fn(el),
              version: el.version + 1,
              versionNonce: Math.floor(Math.random() * 2e9),
            }
          : el;
      }) as never,
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };
  const data = (extra: NonNullable<NoteEl["customData"]>) =>
    patch((el) => ({ customData: { ...el.customData, ...extra } }));
  const pick = (p: Pop) => {
    setShowCustomPicker(false);
    setPop((cur) => (cur === p ? null : p));
  };

  const curSize: NoteSize = first.customData?.size ?? "M";
  const curShape: NoteShape = first.customData?.shape ?? "square";
  const curColor = (isSticky ? first.backgroundColor : first.customData?.color) ?? NOTE_COLORS[0];
  const curFontMode = first.customData?.fontMode ?? "auto";

  // Pad = SVG image; updating color/size/shape regenerates the SVG and updates dimensions cleanly
  const padPatch = (color: string, size: NoteSize, shape: NoteShape) => {
    patch((el) => {
      const titleH = el.customData?.titleH ?? (shape === "rect" ? 74 : 88);
      const dims = padDims(size, shape, titleH);
      return {
        fileId: registerPadFile(api, color, size, shape, titleH),
        width: dims.w,
        height: dims.h,
        customData: { ...el.customData, color, size, shape, titleH },
      };
    });
  };

  const setColor = (c: string) => {
    if (isSticky) {
      const ink = noteTextColor(c);
      api.updateScene({
        elements: scene().map((el) => {
          if (ids.has(el.id)) {
            return {
              ...el,
              backgroundColor: c,
              version: el.version + 1,
              versionNonce: Math.floor(Math.random() * 2e9),
            };
          }
          if (textIds.has(el.id)) {
            return {
              ...el,
              strokeColor: ink,
              version: el.version + 1,
              versionNonce: Math.floor(Math.random() * 2e9),
            };
          }
          return el;
        }) as never,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    } else {
      padPatch(c, curSize, curShape);
    }
  };

  const applyCustomColor = (hex: string) => {
    const clean = hex.trim().startsWith("#") ? hex.trim() : `#${hex.trim()}`;
    if (!/^#[0-9a-f]{6}$/i.test(clean)) return;
    const normalized = clean.toLowerCase();
    setColor(normalized);
    setCustomHex(normalized);
    if (!NOTE_COLORS.includes(normalized) && !customColors.includes(normalized)) {
      const next = [...customColors, normalized].slice(-12);
      setCustomColors(next);
      saveCustomNoteColors(next);
    }
  };

  const setSize = (s: NoteSize) => {
    if (isSticky) {
      patch((el) => {
        const sh = el.customData?.shape ?? "square";
        const { w, h } = noteDimensions(s, sh);
        return {
          x: el.x + (el.width - w) / 2,
          y: el.y + (el.height - h) / 2,
          width: w,
          height: h,
          customData: { ...el.customData, size: s },
        };
      });
    } else {
      padPatch(curColor, s, curShape);
    }
  };

  const setShape = (sh: NoteShape) => {
    if (isSticky) {
      patch((el) => {
        const sz = el.customData?.size ?? "M";
        const { w, h } = noteDimensions(sz, sh);
        return {
          x: el.x + (el.width - w) / 2,
          y: el.y + (el.height - h) / 2,
          width: w,
          height: h,
          customData: { ...el.customData, shape: sh },
        };
      });
    } else {
      padPatch(curColor, curSize, sh);
    }
    setPop(null);
  };

  const setFontMode = (mode: "auto" | number) => {
    api.updateScene({
      elements: scene().map((el) => {
        if (ids.has(el.id)) {
          return {
            ...el,
            customData: { ...el.customData, fontMode: mode },
            version: el.version + 1,
            versionNonce: Math.floor(Math.random() * 2e9),
          };
        }
        if (typeof mode === "number" && textIds.has(el.id)) {
          return {
            ...el,
            fontSize: mode,
            version: el.version + 1,
            versionNonce: Math.floor(Math.random() * 2e9),
          };
        }
        return el;
      }) as never,
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    setPop(null);
  };

  const setLink = () => {
    const url = window.prompt(t.sticky.linkPrompt, first.link ?? "");
    if (url !== null) patch(() => ({ link: url.trim() || null }));
  };
  const setText = (next: string) => patch(() => textPatch(next), true);
  const mark = (k: MarkKind) => setText(toggleMark(raw, k));
  const list = (m: ListMode) => {
    setText(toggleList(raw, m));
    setPop(null);
  };
  const isBold = textEl?.fontFamily === FONT_FAMILY["Lilita One"];
  const setFont = (f: number) => patch(() => ({ fontFamily: f }), true);
  const setV = (v: string) => patch(() => ({ verticalAlign: v }), true);

  const addTag = () => {
    const text = tagText.trim();
    if (!text) return;
    data({ tags: [...(first.customData?.tags ?? []), { text, color: tagColor }] });
    setTagText("");
  };
  const removeTag = (index: number) => {
    data({ tags: (first.customData?.tags ?? []).filter((_, j) => j !== index) });
  };
  const react = (emoji: string) => {
    const r = { ...(first.customData?.reactions ?? {}) };
    r[emoji] = (r[emoji] ?? 0) + 1;
    data({ reactions: r });
    setPop(null);
  };

  const fonts: [number, string, string][] = [
    [FONT_FAMILY.Nunito, t.elementBar.fonts.sans, "Nunito"],
    [FONT_FAMILY.Excalifont, t.elementBar.fonts.hand, "Excalifont"],
    [FONT_FAMILY["Lilita One"], t.elementBar.fonts.bold, "Lilita One"],
    [FONT_FAMILY["Comic Shanns"], t.elementBar.fonts.mono, "Comic Shanns"],
    [FONT_FAMILY.Helvetica, t.elementBar.fonts.classic, "Helvetica, Arial"],
  ];
  const curFont = textEl?.fontFamily ?? FONT_FAMILY.Nunito;
  const hAlign = textEl?.textAlign ?? "center";
  const vAlign = textEl?.verticalAlign ?? "middle";
  const alignH = (v: string) => patch(() => ({ textAlign: v }), true);

  const sizeLabel = (s: NoteSize) =>
    s === "S" ? t.sticky.sizeSmall : s === "M" ? t.sticky.sizeMedium : t.sticky.sizeLarge;

  const btn = (
    key: string,
    title: string,
    icon: React.ReactNode,
    active: boolean,
    onClick: () => void
  ) => (
    <button
      key={key}
      type="button"
      title={title}
      className={`kairo-et-btn ${active ? "active" : ""}`}
      onClick={onClick}
    >
      {icon}
    </button>
  );
  const sep = (k: string) => <div key={k} className="kairo-et-sep" />;
  const wrap = (
    id: Pop,
    title: string,
    trigger: React.ReactNode,
    children: React.ReactNode,
    compact = false
  ) => (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        title={title}
        className={`kairo-et-btn ${pop === id ? "active" : ""}`}
        onClick={() => pick(id)}
      >
        {trigger}
      </button>
      {pop === id && (
        <div className={`kairo-et-popover ${compact ? "kairo-et-pop-compact" : ""}`}>
          {children}
        </div>
      )}
    </div>
  );
  const row = (children: React.ReactNode) => <div className="kairo-et-pop-row">{children}</div>;

  const shapeIcon = (sh: NoteShape) => (
    <span
      className="kairo-note-shape-glyph"
      style={{
        width: sh === "rect" ? 18 : 14,
        height: sh === "rect" ? 12 : 14,
      }}
    />
  );

  const currentTags = first.customData?.tags ?? [];

  return (
    <>
      {/* Shape selector (Square vs Rectangle) — Miro style */}
      {wrap(
        "shape",
        t.sticky.shape,
        <span className="kairo-note-trigger-inline">
          {shapeIcon(curShape)}
          <ChevronDown size={11} />
        </span>,
        <div className="kairo-note-shape-menu">
          <button
            type="button"
            className={`kairo-note-shape-item ${curShape === "square" ? "active" : ""}`}
            onClick={() => setShape("square")}
          >
            {shapeIcon("square")}
            <span>{t.sticky.shapeSquare}</span>
          </button>
          <button
            type="button"
            className={`kairo-note-shape-item ${curShape === "rect" ? "active" : ""}`}
            onClick={() => setShape("rect")}
          >
            {shapeIcon("rect")}
            <span>{t.sticky.shapeRect}</span>
          </button>
        </div>,
        true
      )}

      {/* Sticky-note typography & formatting controls */}
      {isSticky && (
        <>
          {sep("s0")}
          <select
            className="kairo-et-select"
            title={t.elementBar.font}
            value={curFont}
            style={{ fontFamily: fonts.find((f) => f[0] === curFont)?.[2] }}
            onChange={(e) => setFont(Number(e.target.value))}
          >
            {fonts.map(([v, l, css]) => (
              <option key={v} value={v} style={{ fontFamily: css, fontSize: 15 }}>
                {l}
              </option>
            ))}
          </select>

          {/* Auto / manual font size selector */}
          {wrap(
            "fontSize",
            t.sticky.fontSize,
            <span className="kairo-note-trigger-inline" style={{ fontSize: 12, fontWeight: 600 }}>
              {curFontMode === "auto" ? t.sticky.fontAuto : curFontMode}
              <ChevronDown size={11} />
            </span>,
            <div className="kairo-note-fontsize-menu">
              <button
                type="button"
                className={`kairo-note-shape-item ${curFontMode === "auto" ? "active" : ""}`}
                onClick={() => setFontMode("auto")}
              >
                <span>{t.sticky.fontAuto}</span>
              </button>
              {FONT_SIZES.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`kairo-note-shape-item ${curFontMode === sz ? "active" : ""}`}
                  onClick={() => setFontMode(sz)}
                >
                  <span>{sz}</span>
                </button>
              ))}
            </div>,
            true
          )}

          {sep("s1")}
          {wrap(
            "format",
            t.sticky.format,
            <Bold size={16} />,
            row(
              <>
                {btn("b", t.sticky.bold, <Bold size={16} />, isBold, () =>
                  setFont(isBold ? FONT_FAMILY.Nunito : FONT_FAMILY["Lilita One"])
                )}
                {btn(
                  "u",
                  t.sticky.underline,
                  <Underline size={16} />,
                  hasMark(raw, "underline"),
                  () => mark("underline")
                )}
                {btn(
                  "s",
                  t.sticky.strike,
                  <Strikethrough size={16} />,
                  hasMark(raw, "strike"),
                  () => mark("strike")
                )}
              </>
            ),
            true
          )}

          {wrap(
            "align",
            t.sticky.align,
            hAlign === "left" ? (
              <AlignLeft size={16} />
            ) : hAlign === "right" ? (
              <AlignRight size={16} />
            ) : (
              <AlignCenter size={16} />
            ),
            <>
              {row(
                <>
                  {btn("l", t.sticky.alignLeft, <AlignLeft size={16} />, hAlign === "left", () =>
                    alignH("left")
                  )}
                  {btn(
                    "c",
                    t.sticky.alignCenter,
                    <AlignCenter size={16} />,
                    hAlign === "center",
                    () => alignH("center")
                  )}
                  {btn("r", t.sticky.alignRight, <AlignRight size={16} />, hAlign === "right", () =>
                    alignH("right")
                  )}
                </>
              )}
              {row(
                <>
                  {btn(
                    "t",
                    t.sticky.alignTop,
                    <AlignStartHorizontal size={16} style={{ transform: "rotate(90deg)" }} />,
                    vAlign === "top",
                    () => setV("top")
                  )}
                  {btn(
                    "m",
                    t.sticky.alignMiddle,
                    <AlignVerticalJustifyCenter size={16} />,
                    vAlign === "middle",
                    () => setV("middle")
                  )}
                  {btn(
                    "bt",
                    t.sticky.alignBottom,
                    <AlignEndHorizontal size={16} style={{ transform: "rotate(-90deg)" }} />,
                    vAlign === "bottom",
                    () => setV("bottom")
                  )}
                </>
              )}
            </>,
            true
          )}

          {wrap(
            "list",
            t.sticky.list,
            <List size={16} />,
            row(
              <>
                {btn(
                  "bl",
                  t.sticky.bullets,
                  <List size={16} />,
                  currentList(raw) === "bullet",
                  () => list("bullet")
                )}
                {btn(
                  "nl",
                  t.sticky.numbers,
                  <ListOrdered size={16} />,
                  currentList(raw) === "numbered",
                  () => list("numbered")
                )}
              </>
            ),
            true
          )}

          {btn("link", t.sticky.link, <Link2 size={16} />, Boolean(first.link), setLink)}
          {sep("s2")}
        </>
      )}

      {/* Size selector (P / M / G or S / M / L) */}
      {wrap(
        "size",
        t.sticky.size,
        <span className="kairo-note-trigger-inline" style={{ fontWeight: 700, fontSize: 12 }}>
          {sizeLabel(curSize)}
          <ChevronDown size={11} />
        </span>,
        row(
          (["S", "M", "L"] as NoteSize[]).map((s) =>
            btn(s, t.sticky.size, sizeLabel(s), curSize === s, () => {
              setSize(s);
              setPop(null);
            })
          )
        ),
        true
      )}

      {/* Color picker with 4x5 palette + Custom Colors */}
      <div style={{ position: "relative" }}>
        <button
          type="button"
          className="kairo-et-color-trigger"
          title={t.sticky.color}
          onClick={() => pick("color")}
        >
          <span className="kairo-et-color-dot" style={{ background: curColor }} />
        </button>
        {pop === "color" && (
          <div className="kairo-et-popover kairo-et-color-popover kairo-note-color-pop">
            <div className="kairo-et-popover-heading">{t.sticky.defaultColors}</div>
            <div className="kairo-et-color-grid kairo-note-color-grid">
              {NOTE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`kairo-et-color-circle ${curColor.toLowerCase() === c ? "selected" : ""}`}
                  style={{ background: c }}
                  title={c}
                  onClick={() => {
                    setColor(c);
                    setPop(null);
                  }}
                >
                  {curColor.toLowerCase() === c && (
                    <Check size={15} strokeWidth={2.7} color={isLightHex(c) ? "#0f172a" : "#fff"} />
                  )}
                </button>
              ))}
            </div>

            <div className="kairo-et-popover-heading" style={{ marginTop: 10 }}>
              {t.sticky.customColors}
            </div>
            <div className="kairo-et-color-grid kairo-note-color-grid">
              {customColors.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`kairo-et-color-circle ${curColor.toLowerCase() === c ? "selected" : ""}`}
                  style={{ background: c }}
                  title={c}
                  onClick={() => {
                    setColor(c);
                    setPop(null);
                  }}
                >
                  {curColor.toLowerCase() === c && (
                    <Check size={15} strokeWidth={2.7} color={isLightHex(c) ? "#0f172a" : "#fff"} />
                  )}
                </button>
              ))}
              <button
                type="button"
                className="kairo-et-color-circle kairo-note-add-color-btn"
                title={t.sticky.addCustomColor}
                onClick={() => {
                  setCustomHex(curColor);
                  setShowCustomPicker((v) => !v);
                }}
              >
                <Plus size={15} />
              </button>
            </div>

            {showCustomPicker && (
              <div className="kairo-note-custom-picker">
                <input
                  type="color"
                  className="kairo-note-native-color"
                  value={/^#[0-9a-f]{6}$/i.test(customHex) ? customHex : "#a9aea2"}
                  onChange={(e) => {
                    setCustomHex(e.target.value);
                    applyCustomColor(e.target.value);
                  }}
                />
                <input
                  type="text"
                  className="kairo-et-tag-input kairo-note-hex-input"
                  value={customHex}
                  onChange={(e) => {
                    setCustomHex(e.target.value);
                    if (/^#?[0-9a-f]{6}$/i.test(e.target.value.trim())) {
                      applyCustomColor(e.target.value);
                    }
                  }}
                  placeholder="#A9AEA2"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tags popover — available on BOTH Pad (inherited by peeled notes!) and Sticky Notes */}
      {wrap(
        "tag",
        t.sticky.tag,
        <span className="kairo-note-trigger-inline">
          <Tag size={15} />
          {currentTags.length > 0 && (
            <span className="kairo-note-tag-count">{currentTags.length}</span>
          )}
        </span>,
        <div className="kairo-note-tag-pop">
          <div className="kairo-note-tag-input-row">
            <span
              className="kairo-note-tag-dot"
              style={{ background: tagColor }}
              title={t.sticky.color}
            />
            <input
              className="kairo-et-tag-input"
              value={tagText}
              placeholder={t.sticky.tagPlaceholder}
              autoFocus
              onChange={(e) => setTagText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addTag();
                }
              }}
            />
            <button type="button" className="kairo-et-btn" onClick={addTag}>
              <Plus size={14} />
            </button>
          </div>
          <div className="kairo-et-pop-row" style={{ marginTop: 8, justifyContent: "space-between" }}>
            {TAG_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`kairo-et-color-circle ${tagColor === c ? "selected" : ""}`}
                style={{ background: c, width: 20, height: 20 }}
                onClick={() => setTagColor(c)}
              />
            ))}
          </div>
          {currentTags.length > 0 && (
            <div className="kairo-note-tag-list">
              {currentTags.map((g, i) => (
                <button
                  key={`${g.text}-${i}`}
                  type="button"
                  className="kairo-note-tag-pill"
                  style={{
                    background: g.color,
                    color: isLightHex(g.color) ? "#0f172a" : "#fff",
                  }}
                  onClick={() => removeTag(i)}
                  title="Remover tag"
                >
                  <span>{g.text}</span>
                  <span style={{ opacity: 0.75, marginLeft: 4 }}>✕</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {isSticky && (
        <>
          {sep("s3")}
          {btn(
            "author",
            t.sticky.author,
            <UserRound size={16} />,
            Boolean(first.customData?.author),
            () => data({ author: !first.customData?.author })
          )}
          {wrap(
            "emoji",
            t.sticky.emoji,
            <Smile size={16} />,
            <div className="kairo-et-emoji-grid">
              {EMOJIS.map((e) => (
                <button key={e} type="button" onClick={() => react(e)}>
                  {e}
                </button>
              ))}
            </div>,
            true
          )}
          {btn("comment", t.sticky.comment, <MessageCircle size={16} />, false, () =>
            onAddComment(first.x + first.width, first.y)
          )}
        </>
      )}
    </>
  );
};
