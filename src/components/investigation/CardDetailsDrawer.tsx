import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Check,
  Copy,
  Crosshair,
  EyeOff,
  KeyRound,
  Network,
  Plus,
  X,
} from "lucide-react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { TranslationDictionary } from "../../i18n/translations";
import {
  CARD_CATEGORIES,
  CARD_CATEGORY_META,
  CARD_STATUSES,
  CARD_STATUS_META,
  getCardData,
  getCardTitle,
  updateCardOnScene,
  type CardEl,
} from "./cardModel";
import {
  getConnectedSubgraph,
  getElementLabel,
  type GraphEl,
} from "../../utils/connectionGraph";

interface CardDetailsDrawerProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  cardId: string;
  sceneTick: number;
  isFocusActive: boolean;
  onClose: () => void;
  onNavigateToElement: (elementId: string, openIfCard?: boolean) => void;
  onFocusConnections: (elementId: string) => void;
}

export const CardDetailsDrawer: React.FC<CardDetailsDrawerProps> = ({
  t,
  api,
  cardId,
  sceneTick,
  isFocusActive,
  onClose,
  onNavigateToElement,
  onFocusConnections,
}) => {
  void sceneTick;
  const [tagInput, setTagInput] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  const allElements = (api?.getSceneElements() ?? []) as unknown as (CardEl & GraphEl)[];
  const card = allElements.find((e) => !e.isDeleted && e.id === cardId);
  const data = getCardData(card);

  const existingBoardTags = useMemo(() => {
    const set = new Set<string>();
    for (const el of allElements) {
      if (el.isDeleted) continue;
      const d = getCardData(el);
      if (d) d.tags.forEach((tg) => set.add(tg));
    }
    return [...set];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allElements.length, sceneTick]);

  const connections = useMemo(() => {
    if (!card) return [];
    const sub = getConnectedSubgraph(allElements, [card.id], 1);
    return sub.neighbors.map((n) => {
      const target = allElements.find((e) => !e.isDeleted && e.id === n.nodeId);
      const targetCard = getCardData(target);
      const label = target ? getElementLabel(target, allElements) : "";
      return {
        ...n,
        label: label || t.investigation.untitledCard,
        category: targetCard?.category ?? null,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.id, allElements.length, sceneTick]);

  if (!api || !card || !data) return null;

  const title = getCardTitle(card, allElements);
  const patchCard = (patch: Parameters<typeof updateCardOnScene>[2]) => {
    updateCardOnScene(api, card.id, patch);
  };

  const handleAddTag = (raw: string) => {
    const clean = raw.trim().replace(/^#/, "");
    if (!clean || data.tags.includes(clean)) {
      setTagInput("");
      return;
    }
    patchCard({ tags: [...data.tags, clean] });
    setTagInput("");
  };

  const handleRemoveTag = (tag: string) => {
    patchCard({ tags: data.tags.filter((x) => x !== tag) });
  };

  const handleCopyCode = () => {
    if (!data.code) return;
    navigator.clipboard?.writeText(data.code).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1400);
  };

  const suggestedTags = existingBoardTags.filter((tg) => !data.tags.includes(tg)).slice(0, 6);

  return (
    <aside
      className="kairo-card-drawer"
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="kairo-card-drawer-header">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            className="kairo-card-drawer-cat-dot"
            style={{
              background: CARD_CATEGORY_META[data.category].badgeBg,
              color: CARD_CATEGORY_META[data.category].accent,
            }}
          >
            {CARD_CATEGORY_META[data.category].emoji}
          </span>
          <span style={{ fontWeight: 700, fontSize: 15 }}>
            {t.investigation.drawerTitle}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button
            type="button"
            className="kairo-icon-btn"
            style={{ width: 30, height: 30 }}
            onClick={() => onNavigateToElement(card.id, false)}
            title={t.investigation.centerCard}
          >
            <Crosshair size={15} />
          </button>
          <button
            type="button"
            className={`kairo-icon-btn ${isFocusActive ? "active" : ""}`}
            style={{ width: 30, height: 30 }}
            onClick={() => onFocusConnections(card.id)}
            title={t.investigation.focusConnections}
          >
            <Network size={15} />
          </button>
          <button
            type="button"
            className="kairo-icon-btn"
            style={{ width: 30, height: 30 }}
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="kairo-card-drawer-body">
        {/* Title */}
        <label className="kairo-card-field">
          <span className="kairo-card-label">{t.investigation.titleLabel}</span>
          <input
            className="kairo-card-input"
            value={title}
            onChange={(e) => patchCard({ title: e.target.value })}
            placeholder={t.investigation.titlePlaceholder}
          />
        </label>

        {/* Category */}
        <div className="kairo-card-field">
          <span className="kairo-card-label">{t.investigation.categoryLabel}</span>
          <div className="kairo-card-chip-grid">
            {CARD_CATEGORIES.map((cat) => {
              const meta = CARD_CATEGORY_META[cat];
              const active = data.category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  className={`kairo-card-choice ${active ? "active" : ""}`}
                  style={
                    active
                      ? { borderColor: meta.accent, background: meta.badgeBg, color: meta.accent }
                      : undefined
                  }
                  onClick={() => patchCard({ category: cat })}
                >
                  <span>{meta.emoji}</span>
                  <span>{t.investigation.categories[cat]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Status */}
        <div className="kairo-card-field">
          <span className="kairo-card-label">{t.investigation.statusLabel}</span>
          <div className="kairo-card-status-grid">
            {CARD_STATUSES.map((st) => {
              const meta = CARD_STATUS_META[st];
              const active = data.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  className={`kairo-card-choice ${active ? "active" : ""}`}
                  style={
                    active
                      ? { borderColor: meta.color, background: meta.bg, color: meta.color }
                      : undefined
                  }
                  onClick={() => patchCard({ status: st })}
                >
                  {t.investigation.statuses[st]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Code / Cipher / Room Coord */}
        <div className="kairo-card-field">
          <span className="kairo-card-label">{t.investigation.codeLabel}</span>
          <div className="kairo-card-code-row">
            <KeyRound size={14} className="kairo-card-code-icon" />
            <input
              className="kairo-card-input kairo-card-code-input"
              value={data.code}
              onChange={(e) => patchCard({ code: e.target.value })}
              placeholder={t.investigation.codePlaceholder}
            />
            {data.code && (
              <button
                type="button"
                className="kairo-icon-btn"
                style={{ width: 30, height: 30, flexShrink: 0 }}
                onClick={handleCopyCode}
                title={t.investigation.copyCode}
              >
                {copiedCode ? <Check size={14} /> : <Copy size={14} />}
              </button>
            )}
          </div>
        </div>

        {/* Tags */}
        <div className="kairo-card-field">
          <span className="kairo-card-label">{t.investigation.tagsLabel}</span>
          <div className="kairo-card-tags-wrap">
            {data.tags.map((tag) => (
              <span key={tag} className="kairo-card-tag-editable">
                #{tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  aria-label={`Remove ${tag}`}
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
          <div className="kairo-card-tag-add-row">
            <input
              className="kairo-card-input"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddTag(tagInput);
                }
              }}
              placeholder={t.investigation.tagPlaceholder}
            />
            <button
              type="button"
              className="kairo-icon-btn"
              style={{ width: 34, height: 34, flexShrink: 0 }}
              onClick={() => handleAddTag(tagInput)}
              title={t.investigation.addTag}
            >
              <Plus size={15} />
            </button>
          </div>
          {suggestedTags.length > 0 && (
            <div className="kairo-card-tag-suggestions">
              {suggestedTags.map((tg) => (
                <button
                  key={tg}
                  type="button"
                  className="kairo-card-tag-suggest"
                  onClick={() => handleAddTag(tg)}
                >
                  + #{tg}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Detailed Notes / Dossier */}
        <label className="kairo-card-field">
          <span className="kairo-card-label">{t.investigation.notesLabel}</span>
          <textarea
            className="kairo-card-textarea"
            rows={6}
            value={data.notes}
            onChange={(e) => patchCard({ notes: e.target.value })}
            placeholder={t.investigation.notesPlaceholder}
          />
        </label>

        {/* Spoiler toggle */}
        <label className="kairo-card-spoiler-toggle">
          <input
            type="checkbox"
            checked={Boolean(data.spoiler)}
            onChange={(e) => patchCard({ spoiler: e.target.checked })}
          />
          <EyeOff size={14} />
          <span>{t.investigation.spoilerToggle}</span>
        </label>

        {/* Connected elements */}
        <div className="kairo-card-field">
          <div className="kairo-card-connections-head">
            <span className="kairo-card-label" style={{ margin: 0 }}>
              {t.investigation.connectionsLabel} ({connections.length})
            </span>
            {connections.length > 0 && (
              <button
                type="button"
                className="kairo-card-link-btn"
                onClick={() => onFocusConnections(card.id)}
              >
                <Network size={13} />
                {t.investigation.focusConnections}
              </button>
            )}
          </div>
          {connections.length === 0 ? (
            <div className="kairo-card-empty-conn">{t.investigation.noConnections}</div>
          ) : (
            <div className="kairo-card-conn-list">
              {connections.map((c) => (
                <button
                  key={`${c.nodeId}-${c.edgeId}`}
                  type="button"
                  className="kairo-card-conn-item"
                  onClick={() => onNavigateToElement(c.nodeId, true)}
                >
                  <span className="kairo-card-conn-dir">
                    {c.direction === "out" && <ArrowRight size={13} />}
                    {c.direction === "in" && <ArrowLeft size={13} />}
                    {c.direction === "both" && <ArrowLeftRight size={13} />}
                  </span>
                  <span className="kairo-card-conn-text">
                    <span className="kairo-card-conn-title">
                      {c.category ? `${CARD_CATEGORY_META[c.category].emoji} ` : ""}
                      {c.label}
                    </span>
                    {c.edgeLabel && (
                      <span className="kairo-card-conn-edge">{c.edgeLabel}</span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
