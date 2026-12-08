import React, { useEffect, useState } from "react";
import { Check, Trash2, X } from "lucide-react";
import type { KairoComment } from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";

interface CommentsLayerProps {
  t: TranslationDictionary;
  comments: KairoComment[];
  activeCommentMode: boolean;
  viewport: { scrollX: number; scrollY: number; zoom: number };
  onAddComment: (sceneX: number, sceneY: number, text: string) => void;
  onToggleResolve: (id: string) => void;
  onDeleteComment: (id: string) => void;
  onCancelCommentMode: () => void;
}

export const CommentsLayer: React.FC<CommentsLayerProps> = ({
  t,
  comments,
  activeCommentMode,
  viewport,
  onAddComment,
  onToggleResolve,
  onDeleteComment,
  onCancelCommentMode,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ sceneX: number; sceneY: number; text: string } | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDraft(null);
        setSelectedId(null);
        if (activeCommentMode) onCancelCommentMode();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeCommentMode, onCancelCommentMode]);

  const toScreen = (sceneX: number, sceneY: number) => ({
    x: (sceneX + viewport.scrollX) * viewport.zoom,
    y: (sceneY + viewport.scrollY) * viewport.zoom,
  });

  const handlePlaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activeCommentMode) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    const sceneX = clientX / viewport.zoom - viewport.scrollX;
    const sceneY = clientY / viewport.zoom - viewport.scrollY;
    setSelectedId(null);
    setDraft({ sceneX, sceneY, text: "" });
  };

  const handleSaveDraft = () => {
    if (!draft) return;
    const trimmed = draft.text.trim();
    if (!trimmed) return;
    onAddComment(draft.sceneX, draft.sceneY, trimmed);
    setDraft(null);
    onCancelCommentMode();
  };

  return (
    <>
      {activeCommentMode && (
        <>
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 25,
              cursor: "crosshair",
            }}
            onClick={handlePlaceClick}
          />
          <div className="kairo-comment-banner">{t.comments.clickToPlace}</div>
        </>
      )}

      {comments.map((comment, index) => {
        const pos = toScreen(comment.x, comment.y);
        const isOpen = selectedId === comment.id;
        return (
          <div
            key={comment.id}
            className="kairo-comment-pin"
            style={{ left: pos.x, top: pos.y }}
          >
            <button
              type="button"
              className={`kairo-comment-bubble ${comment.resolved ? "resolved" : ""}`}
              onClick={(e) => {
                e.stopPropagation();
                setDraft(null);
                setSelectedId(isOpen ? null : comment.id);
              }}
              title={comment.text}
            >
              {comment.resolved ? <Check size={14} /> : index + 1}
            </button>

            {isOpen && (
              <div
                className="kairo-comment-popover"
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 6,
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: 12 }}>
                    {comment.author}
                  </span>
                  <button
                    type="button"
                    className="kairo-icon-btn"
                    style={{ width: 24, height: 24 }}
                    onClick={() => setSelectedId(null)}
                    aria-label="Close"
                  >
                    <X size={14} />
                  </button>
                </div>
                <div
                  style={{
                    fontSize: 13,
                    lineHeight: 1.45,
                    whiteSpace: "pre-wrap",
                    marginBottom: 10,
                    color: "#1e293b",
                  }}
                >
                  {comment.text}
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    className="kairo-btn-secondary"
                    style={{ flex: 1, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 4 }}
                    onClick={() => onToggleResolve(comment.id)}
                  >
                    <Check size={13} />
                    {t.comments.resolve}
                  </button>
                  <button
                    type="button"
                    className="kairo-btn-secondary"
                    style={{ color: "#ef4444", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                    onClick={() => {
                      setSelectedId(null);
                      onDeleteComment(comment.id);
                    }}
                    title={t.comments.delete}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {draft && (() => {
        const pos = toScreen(draft.sceneX, draft.sceneY);
        return (
          <div
            className="kairo-comment-pin"
            style={{ left: pos.x, top: pos.y, zIndex: 55 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="kairo-comment-bubble">+</div>
            <div className="kairo-comment-popover">
              <textarea
                className="kairo-comment-textarea"
                value={draft.text}
                onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                placeholder={t.comments.placeholder}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                    handleSaveDraft();
                  }
                }}
              />
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                <button
                  type="button"
                  className="kairo-btn-primary"
                  onClick={handleSaveDraft}
                >
                  {t.comments.save}
                </button>
                <button
                  type="button"
                  className="kairo-btn-secondary"
                  onClick={() => setDraft(null)}
                >
                  {t.comments.cancel}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
};
