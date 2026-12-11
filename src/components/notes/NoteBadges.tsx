import React from "react";
import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { TranslationDictionary } from "../../i18n/translations";
import { isLightHex } from "../element-toolbar/shared";
import { noteKind, type NoteEl } from "./noteModel";

type Props = {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  viewport: { scrollX: number; scrollY: number; zoom: number };
  sceneTick: number;
};

/** Author / tag chips (inside the note, bottom-left) and emoji reactions (below it). */
export const NoteBadges: React.FC<Props> = ({ t, api, viewport, sceneTick }) => {
  void sceneTick;
  if (!api) return null;
  const { zoom: z, scrollX, scrollY } = viewport;
  const notes = (api.getSceneElements() as unknown as NoteEl[]).filter(
    (e) => !e.isDeleted && noteKind(e) === "sticky" &&
      (e.customData?.author || e.customData?.tags?.length || Object.keys(e.customData?.reactions ?? {}).length)
  );
  const dropReaction = (n: NoteEl, emoji: string) => {
    const r = { ...(n.customData?.reactions ?? {}) };
    if ((r[emoji] ?? 0) > 1) r[emoji]--; else delete r[emoji];
    api.updateScene({
      elements: api.getSceneElements().map((e) =>
        e.id === n.id ? { ...e, customData: { ...n.customData, reactions: r }, version: e.version + 1 } : e
      ) as never,
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };
  const left = (n: NoteEl) => (n.x + scrollX) * z;
  const top = (n: NoteEl) => (n.y + scrollY) * z;
  return (
    <>
      {notes.map((n) => {
        const d = n.customData!;
        const reactions = Object.entries(d.reactions ?? {});
        return (
          <React.Fragment key={n.id}>
            {(d.author || d.tags?.length) && (
              <div className="kairo-note-chips" style={{ left: left(n) + 8 * z, top: top(n) + (n.height - 8) * z, maxWidth: (n.width - 16) * z, fontSize: Math.max(8, 11 * z) }}>
                {d.author && <span className="kairo-note-chip kairo-note-author">{t.comments.authorDefault}</span>}
                {d.tags?.map((g, i) => (
                  <span key={i} className="kairo-note-chip" style={{ background: g.color, color: isLightHex(g.color) ? "#0f172a" : "#fff" }}>{g.text}</span>
                ))}
              </div>
            )}
            {reactions.length > 0 && (
              <div className="kairo-note-reactions" style={{ left: left(n), top: top(n) + (n.height + 6) * z, fontSize: Math.max(9, 12 * z) }}>
                {reactions.map(([emoji, count]) => (
                  <button key={emoji} type="button" className="kairo-note-reaction" onClick={() => dropReaction(n, emoji)}>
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
