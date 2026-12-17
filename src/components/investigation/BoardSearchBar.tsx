import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  FileText,
  Frame,
  MessageSquare,
  Search,
  Shapes,
  StickyNote,
  Type,
  X,
} from "lucide-react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { KairoComment, KairoRichText } from "../../types/kairo";
import type { TranslationDictionary } from "../../i18n/translations";
import {
  CARD_CATEGORIES,
  CARD_CATEGORY_META,
  CARD_STATUSES,
  CARD_STATUS_META,
  type CardCategory,
  type CardStatus,
} from "./cardModel";
import {
  searchBoard,
  type BoardSearchResult,
  type SearchScope,
} from "../../utils/boardSearch";

interface BoardSearchBarProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  richTexts: readonly KairoRichText[];
  comments: readonly KairoComment[];
  sceneTick: number;
  onClose: () => void;
  onSelectResult: (result: BoardSearchResult, openDetails: boolean) => void;
}

export const BoardSearchBar: React.FC<BoardSearchBarProps> = ({
  t,
  api,
  richTexts,
  comments,
  sceneTick,
  onClose,
  onSelectResult,
}) => {
  void sceneTick;
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<SearchScope>("all");
  const [cardCategory, setCardCategory] = useState<CardCategory | "all">("all");
  const [cardStatus, setCardStatus] = useState<CardStatus | "all">("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const results = useMemo(() => {
    const elements = api ? api.getSceneElements() : [];
    return searchBoard({
      elements,
      richTexts,
      comments,
      query,
      scope,
      cardCategory,
      cardStatus,
      untitledLabel: t.investigation.untitledCard,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, richTexts, comments, query, scope, cardCategory, cardStatus, sceneTick, t.investigation.untitledCard]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, scope, cardCategory, cardStatus]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "ArrowDown" && results.length > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % results.length);
      return;
    }
    if (e.key === "ArrowUp" && results.length > 0) {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + results.length) % results.length);
      return;
    }
    if (e.key === "Enter" && results[activeIndex]) {
      e.preventDefault();
      const picked = results[activeIndex];
      onSelectResult(picked, picked.kind === "card");
    }
  };

  const renderKindIcon = (item: BoardSearchResult) => {
    if (item.kind === "card" && item.cardCategory) {
      return <span style={{ fontSize: 14 }}>{CARD_CATEGORY_META[item.cardCategory].emoji}</span>;
    }
    switch (item.kind) {
      case "sticky":
        return <StickyNote size={14} />;
      case "frame":
        return <Frame size={14} />;
      case "comment":
        return <MessageSquare size={14} />;
      case "text":
      case "richText":
        return <Type size={14} />;
      default:
        return <Shapes size={14} />;
    }
  };

  const scopes: { id: SearchScope; label: string }[] = [
    { id: "all", label: t.search.scopeAll },
    { id: "cards", label: t.search.scopeCards },
    { id: "notes", label: t.search.scopeNotes },
    { id: "text", label: t.search.scopeText },
    { id: "comments", label: t.search.scopeComments },
  ];

  return (
    <div
      className="kairo-search-panel"
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={handleKeyDown}
    >
      <div className="kairo-search-input-row">
        <Search size={16} className="kairo-search-icon" />
        <input
          ref={inputRef}
          className="kairo-search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search.placeholder}
        />
        <span className="kairo-search-count">{results.length}</span>
        <button
          type="button"
          className="kairo-icon-btn"
          style={{ width: 28, height: 28 }}
          onClick={onClose}
          aria-label="Close"
        >
          <X size={15} />
        </button>
      </div>

      <div className="kairo-search-scopes">
        {scopes.map((sc) => (
          <button
            key={sc.id}
            type="button"
            className={`kairo-search-pill ${scope === sc.id ? "active" : ""}`}
            onClick={() => setScope(sc.id)}
          >
            {sc.label}
          </button>
        ))}
      </div>

      {(scope === "cards" || scope === "all") && (
        <div className="kairo-search-card-filters">
          <select
            className="kairo-search-select"
            value={cardCategory}
            onChange={(e) => {
              const v = e.target.value as CardCategory | "all";
              setCardCategory(v);
              if (v !== "all") setScope("cards");
            }}
          >
            <option value="all">{t.search.allCategories}</option>
            {CARD_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CARD_CATEGORY_META[cat].emoji} {t.investigation.categories[cat]}
              </option>
            ))}
          </select>

          <select
            className="kairo-search-select"
            value={cardStatus}
            onChange={(e) => {
              const v = e.target.value as CardStatus | "all";
              setCardStatus(v);
              if (v !== "all") setScope("cards");
            }}
          >
            <option value="all">{t.search.allStatuses}</option>
            {CARD_STATUSES.map((st) => (
              <option key={st} value={st}>
                {t.investigation.statuses[st]}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="kairo-search-results">
        {results.length === 0 ? (
          <div className="kairo-search-empty">{t.search.empty}</div>
        ) : (
          results.slice(0, 60).map((item, idx) => (
            <div
              key={`${item.kind}-${item.id}`}
              className={`kairo-search-item ${idx === activeIndex ? "active" : ""}`}
              onMouseEnter={() => setActiveIndex(idx)}
              onClick={() => onSelectResult(item, false)}
            >
              <span className="kairo-search-item-icon">{renderKindIcon(item)}</span>
              <div className="kairo-search-item-body">
                <div className="kairo-search-item-title">
                  <span>{item.title}</span>
                  {item.cardStatus && (
                    <span
                      className="kairo-search-status-badge"
                      style={{
                        background: CARD_STATUS_META[item.cardStatus].bg,
                        color: CARD_STATUS_META[item.cardStatus].color,
                      }}
                    >
                      {t.investigation.statuses[item.cardStatus]}
                    </span>
                  )}
                </div>
                {item.snippet && (
                  <div className="kairo-search-item-snippet">{item.snippet}</div>
                )}
              </div>
              {item.kind === "card" && (
                <button
                  type="button"
                  className="kairo-icon-btn"
                  style={{ width: 26, height: 26, flexShrink: 0 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectResult(item, true);
                  }}
                  title={t.investigation.openDetails}
                >
                  <FileText size={13} />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      <div className="kairo-search-footer-hint">{t.search.keyboardHint}</div>
    </div>
  );
};
