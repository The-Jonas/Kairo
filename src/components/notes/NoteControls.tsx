import React, { useState } from "react";
import { CaptureUpdateAction, FONT_FAMILY } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  AlignCenter, AlignEndHorizontal, AlignLeft, AlignRight, AlignStartHorizontal, AlignVerticalJustifyCenter, Bold,
  Check, Link2, List, ListOrdered, MessageCircle, Smile, Strikethrough, Tag, Underline, UserRound,
} from "lucide-react";
import type { TranslationDictionary } from "../../i18n/translations";
import { isLightHex } from "../element-toolbar/shared";
import { currentList, hasMark, textPatch, toggleList, toggleMark, type ListMode, type MarkKind } from "./noteFormat";
import { padDims, registerPadFile } from "./padArt";
import { NOTE_COLORS, NOTE_SIZES, type NoteEl, type NoteSize } from "./noteModel";

type Props = {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI;
  kind: "sticky" | "pad";
  targets: NoteEl[];
  onAddComment: (sceneX: number, sceneY: number) => void;
};

type Pop = "color" | "format" | "align" | "list" | "size" | "tag" | "emoji" | null;
type TextEl = NoteEl & { verticalAlign?: string };
const TAG_COLORS = ["#f87171", "#fb923c", "#facc15", "#4ade80", "#60a5fa", "#a78bfa", "#f472b6", "#475569"];
const EMOJIS = ["👍", "👎", "❤️", "😂", "🎉", "🔥", "👏", "🤔", "😮", "😢", "✅", "❌", "⭐", "💡", "🚀", "👀", "🙏", "💯"];

/** Floating bar for a selected sticky note or pad. Popovers keep the bar short. */
export const NoteControls: React.FC<Props> = ({ t, api, kind, targets, onAddComment }) => {
  const [pop, setPop] = useState<Pop>(null);
  const [tagText, setTagText] = useState("");
  const [tagColor, setTagColor] = useState(TAG_COLORS[0]);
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
        return hit ? { ...el, ...fn(el), version: el.version + 1, versionNonce: Math.floor(Math.random() * 2e9) } : el;
      }) as never,
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };
  const data = (extra: NonNullable<NoteEl["customData"]>) => patch((el) => ({ customData: { ...el.customData, ...extra } }));
  const pick = (p: Pop) => setPop((cur) => (cur === p ? null : p));

  // pad = one SVG image: color/size change means a new picture
  const padPatch = (color: string, size: NoteSize) =>
    patch((el) => ({
      fileId: registerPadFile(api, color, size), width: padDims(size).w, height: padDims(size).h,
      customData: { ...el.customData, color, size },
    }));
  const setColor = (c: string) => (isSticky ? patch(() => ({ backgroundColor: c })) : padPatch(c, first.customData?.size ?? "M"));
  const setSize = (s: NoteSize) =>
    isSticky
      ? patch((el) => {
          const v = NOTE_SIZES[s];
          return { x: el.x + (el.width - v) / 2, y: el.y + (el.height - v) / 2, width: v, height: v, customData: { ...el.customData, size: s } };
        })
      : padPatch(first.customData?.color ?? NOTE_COLORS[0], s);
  const isRound = isSticky ? first.roundness != null : first.customData?.round !== false;
  const setRound = (r: boolean) =>
    isSticky ? patch(() => ({ roundness: r ? { type: 3 } : null })) : data({ round: r });
  const setLink = () => {
    const url = window.prompt(t.sticky.linkPrompt, first.link ?? "");
    if (url !== null) patch(() => ({ link: url.trim() || null }));
  };
  const setText = (next: string) => patch(() => textPatch(next), true);
  const mark = (k: MarkKind) => setText(toggleMark(raw, k));
  const list = (m: ListMode) => { setText(toggleList(raw, m)); setPop(null); };
  const isBold = textEl?.fontFamily === FONT_FAMILY["Lilita One"];
  const setFont = (f: number) => patch(() => ({ fontFamily: f }), true);
  const setV = (v: string) => patch(() => ({ verticalAlign: v }), true);

  const addTag = () => {
    const text = tagText.trim();
    if (!text) return;
    data({ tags: [...(first.customData?.tags ?? []), { text, color: tagColor }] });
    setTagText("");
  };
  const react = (emoji: string) => {
    const r = { ...(first.customData?.reactions ?? {}) };
    r[emoji] = (r[emoji] ?? 0) + 1;
    data({ reactions: r });
    setPop(null);
  };

  const fonts: [number, string, string][] = [
    [FONT_FAMILY.Nunito, t.elementBar.fonts.sans, "Nunito"], [FONT_FAMILY.Excalifont, t.elementBar.fonts.hand, "Excalifont"],
    [FONT_FAMILY["Lilita One"], t.elementBar.fonts.bold, "Lilita One"], [FONT_FAMILY["Comic Shanns"], t.elementBar.fonts.mono, "Comic Shanns"],
    [FONT_FAMILY.Helvetica, t.elementBar.fonts.classic, "Helvetica, Arial"],
  ];
  const curFont = textEl?.fontFamily ?? FONT_FAMILY.Nunito;
  const curSize = first.customData?.size ?? "M";
  const hAlign = textEl?.textAlign ?? "center";
  const vAlign = textEl?.verticalAlign ?? "middle";
  const alignH = (v: string) => patch(() => ({ textAlign: v }), true);

  const btn = (key: string, title: string, icon: React.ReactNode, active: boolean, onClick: () => void) => (
    <button key={key} type="button" title={title} className={`kairo-et-btn ${active ? "active" : ""}`} onClick={onClick}>{icon}</button>
  );
  const sep = (k: string) => <div key={k} className="kairo-et-sep" />;
  const wrap = (id: Pop, title: string, trigger: React.ReactNode, children: React.ReactNode, compact = false) => (
    <div style={{ position: "relative" }}>
      <button type="button" title={title} className={`kairo-et-btn ${pop === id ? "active" : ""}`} onClick={() => pick(id)}>{trigger}</button>
      {pop === id && <div className={`kairo-et-popover ${compact ? "kairo-et-pop-compact" : ""}`}>{children}</div>}
    </div>
  );
  const row = (children: React.ReactNode) => <div className="kairo-et-pop-row">{children}</div>;
  const cornerIcon = (r: boolean) => <span style={{ width: 15, height: 15, border: "2px solid currentColor", borderRadius: r ? 5 : 0 }} />;
  const colorNow = isSticky ? first.backgroundColor : first.customData?.color;

  return (
    <>
      {isSticky && (
        <>
          <select className="kairo-et-select" title={t.elementBar.font} value={curFont}
            style={{ fontFamily: fonts.find((f) => f[0] === curFont)?.[2] }} onChange={(e) => setFont(Number(e.target.value))}>
            {fonts.map(([v, l, css]) => <option key={v} value={v} style={{ fontFamily: css, fontSize: 15 }}>{l}</option>)}
          </select>
          {sep("s1")}
          {wrap("format", t.sticky.format, <Bold size={16} />, row(<>
            {btn("b", t.sticky.bold, <Bold size={16} />, isBold, () => setFont(isBold ? FONT_FAMILY.Nunito : FONT_FAMILY["Lilita One"]))}
            {btn("u", t.sticky.underline, <Underline size={16} />, hasMark(raw, "underline"), () => mark("underline"))}
            {btn("s", t.sticky.strike, <Strikethrough size={16} />, hasMark(raw, "strike"), () => mark("strike"))}
          </>), true)}
          {wrap("align", t.sticky.align,
            hAlign === "left" ? <AlignLeft size={16} /> : hAlign === "right" ? <AlignRight size={16} /> : <AlignCenter size={16} />,
            <>
              {row(<>
                {btn("l", t.sticky.alignLeft, <AlignLeft size={16} />, hAlign === "left", () => alignH("left"))}
                {btn("c", t.sticky.alignCenter, <AlignCenter size={16} />, hAlign === "center", () => alignH("center"))}
                {btn("r", t.sticky.alignRight, <AlignRight size={16} />, hAlign === "right", () => alignH("right"))}
              </>)}
              {row(<>
                {btn("t", t.sticky.alignTop, <AlignStartHorizontal size={16} style={{ transform: "rotate(90deg)" }} />, vAlign === "top", () => setV("top"))}
                {btn("m", t.sticky.alignMiddle, <AlignVerticalJustifyCenter size={16} />, vAlign === "middle", () => setV("middle"))}
                {btn("bt", t.sticky.alignBottom, <AlignEndHorizontal size={16} style={{ transform: "rotate(-90deg)" }} />, vAlign === "bottom", () => setV("bottom"))}
              </>)}
            </>, true)}
          {wrap("list", t.sticky.list, <List size={16} />, row(<>
            {btn("bl", t.sticky.bullets, <List size={16} />, currentList(raw) === "bullet", () => list("bullet"))}
            {btn("nl", t.sticky.numbers, <ListOrdered size={16} />, currentList(raw) === "numbered", () => list("numbered"))}
          </>), true)}
          {btn("link", t.sticky.link, <Link2 size={16} />, Boolean(first.link), setLink)}
          {sep("s2")}
        </>
      )}
      {[true, false].map((r) => btn(String(r), r ? t.sticky.cornersRound : t.sticky.cornersSquare, cornerIcon(r), isRound === r, () => setRound(r)))}
      {wrap("size", t.sticky.size, <span style={{ fontWeight: 700 }}>{curSize}</span>,
        row((["S", "M", "L"] as NoteSize[]).map((s) => btn(s, t.sticky.size, s, curSize === s, () => { setSize(s); setPop(null); }))), true)}
      <div style={{ position: "relative" }}>
        <button type="button" className="kairo-et-color-trigger" title={t.sticky.color} onClick={() => pick("color")}>
          <span className="kairo-et-color-dot" style={{ background: colorNow }} />
        </button>
        {pop === "color" && (
          <div className="kairo-et-popover kairo-et-color-popover">
            <div className="kairo-et-popover-heading">{t.sticky.color}</div>
            <div className="kairo-et-color-grid">
              {NOTE_COLORS.map((c) => (
                <button key={c} type="button" className={`kairo-et-color-circle ${colorNow === c ? "selected" : ""}`} style={{ background: c }}
                  title={c} onClick={() => { setColor(c); setPop(null); }}>
                  {colorNow === c && <Check size={16} strokeWidth={2.7} color={isLightHex(c) ? "#0f172a" : "#fff"} />}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {isSticky && (
        <>
          {sep("s3")}
          {btn("author", t.sticky.author, <UserRound size={16} />, Boolean(first.customData?.author), () => data({ author: !first.customData?.author }))}
          {wrap("tag", t.sticky.tag, <Tag size={16} />, (
            <>
              <div className="kairo-et-popover-heading">{t.sticky.tag}</div>
              <div className="kairo-et-pop-row" style={{ marginBottom: 8 }}>
                {TAG_COLORS.map((c) => (
                  <button key={c} type="button" className={`kairo-et-color-circle ${tagColor === c ? "selected" : ""}`}
                    style={{ background: c, width: 24, height: 24 }} onClick={() => setTagColor(c)} />
                ))}
              </div>
              {row(<>
                <input className="kairo-et-tag-input" value={tagText} placeholder={t.sticky.tagPlaceholder}
                  onChange={(e) => setTagText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTag()} />
                <button type="button" className="kairo-et-btn" onClick={addTag}>{t.sticky.tagAdd}</button>
              </>)}
              {(first.customData?.tags ?? []).map((g, i) => (
                <button key={i} type="button" className="kairo-et-btn" style={{ marginTop: 6, gap: 6 }}
                  onClick={() => data({ tags: (first.customData?.tags ?? []).filter((_, j) => j !== i) })}>
                  <span className="kairo-et-color-dot" style={{ background: g.color, width: 12, height: 12 }} /> {g.text} ✕
                </button>
              ))}
            </>
          ))}
          {wrap("emoji", t.sticky.emoji, <Smile size={16} />, (
            <div className="kairo-et-emoji-grid">
              {EMOJIS.map((e) => <button key={e} type="button" onClick={() => react(e)}>{e}</button>)}
            </div>
          ), true)}
          {btn("comment", t.sticky.comment, <MessageCircle size={16} />, false, () => onAddComment(first.x + first.width, first.y))}
        </>
      )}
    </>
  );
};
