import React, { useState } from "react";
import { Eye, EyeOff, FileText, KeyRound } from "lucide-react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { TranslationDictionary } from "../../i18n/translations";
import {
  CARD_CATEGORY_META,
  CARD_STATUS_META,
  getCardData,
  type CardEl,
} from "./cardModel";

interface CardBadgesProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  viewport: { scrollX: number; scrollY: number; zoom: number };
  sceneTick: number;
  activeCardId: string | null;
  onOpenCardDetails: (cardId: string) => void;
}

export const CardBadges: React.FC<CardBadgesProps> = ({
  t,
  api,
  viewport,
  sceneTick,
  activeCardId,
  onOpenCardDetails,
}) => {
  void sceneTick;
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});

  if (!api || viewport.zoom < 0.3) return null;

  const { zoom: z, scrollX, scrollY } = viewport;
  const cards = (api.getSceneElements() as unknown as CardEl[]).filter(
    (e) => !e.isDeleted && Boolean(getCardData(e))
  );

  if (cards.length === 0) return null;

  const toggleSpoiler = (id: string) => {
    setRevealedSpoilers((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <>
      {cards.map((card) => {
        const data = getCardData(card)!;
        const catMeta = CARD_CATEGORY_META[data.category];
        const statusMeta = CARD_STATUS_META[data.status];
        const sx = (card.x + scrollX) * z;
        const sy = (card.y + scrollY) * z;
        const sw = card.width * z;
        const sh = card.height * z;
        const isSpoilerHidden = Boolean(data.spoiler && !revealedSpoilers[card.id]);
        const isOpen = activeCardId === card.id;
        const fontSize = Math.max(9, Math.min(12, 10.5 * z));

        return (
          <React.Fragment key={card.id}>
            {/* Top header strip pinned to the top edge of the card */}
            <div
              className={`kairo-card-top-bar ${isOpen ? "is-open" : ""}`}
              style={{
                left: sx + 6 * z,
                top: sy + 5 * z,
                width: Math.max(60, sw - 12 * z),
                fontSize,
              }}
            >
              <span
                className="kairo-card-pill"
                style={{ background: catMeta.badgeBg, color: catMeta.accent }}
              >
                <span>{catMeta.emoji}</span>
                <span>{t.investigation.categories[data.category]}</span>
              </span>

              <div className="kairo-card-top-right">
                <span
                  className="kairo-card-status-dot"
                  style={{ background: statusMeta.bg, color: statusMeta.color }}
                  title={t.investigation.statuses[data.status]}
                >
                  {t.investigation.statuses[data.status]}
                </span>
                <button
                  type="button"
                  className={`kairo-card-open-btn ${isOpen ? "active" : ""}`}
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenCardDetails(card.id);
                  }}
                  title={t.investigation.openDetails}
                >
                  <FileText size={Math.max(10, Math.min(13, 12 * z))} />
                </button>
              </div>
            </div>

            {/* Spoiler mask */}
            {data.spoiler && (
              <div
                className={`kairo-card-spoiler ${isSpoilerHidden ? "hidden" : "revealed"}`}
                style={{
                  left: sx + 4 * z,
                  top: sy + 28 * z,
                  width: Math.max(40, sw - 8 * z),
                  height: Math.max(24, sh - 52 * z),
                }}
              >
                <button
                  type="button"
                  className="kairo-card-spoiler-btn"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSpoiler(card.id);
                  }}
                >
                  {isSpoilerHidden ? <Eye size={13} /> : <EyeOff size={12} />}
                  <span>
                    {isSpoilerHidden
                      ? t.investigation.revealSpoiler
                      : t.investigation.hideSpoiler}
                  </span>
                </button>
              </div>
            )}

            {/* Bottom footer: code chip, tags, notes indicator */}
            {(data.code || data.tags.length > 0 || data.notes.trim()) && (
              <div
                className="kairo-card-footer"
                style={{
                  left: sx + 6 * z,
                  top: sy + sh - 5 * z,
                  maxWidth: Math.max(60, sw - 12 * z),
                  fontSize: Math.max(8.5, Math.min(11, 10 * z)),
                }}
              >
                {data.code && !isSpoilerHidden && (
                  <span className="kairo-card-code-chip">
                    <KeyRound size={Math.max(9, Math.min(11, 10 * z))} />
                    {data.code}
                  </span>
                )}
                {data.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className="kairo-card-tag-chip">
                    #{tag}
                  </span>
                ))}
                {data.tags.length > 3 && (
                  <span className="kairo-card-tag-chip">+{data.tags.length - 3}</span>
                )}
                {data.notes.trim() && (
                  <span
                    className="kairo-card-notes-dot"
                    title={t.investigation.hasNotes}
                  >
                    ●
                  </span>
                )}
              </div>
            )}
          </React.Fragment>
        );
      })}
    </>
  );
};
