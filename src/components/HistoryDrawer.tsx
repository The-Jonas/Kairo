import React from "react";
import { History, RotateCcw, Save, X } from "lucide-react";
import type { KairoHistoryEntry, Language } from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";

interface HistoryDrawerProps {
  t: TranslationDictionary;
  language: Language;
  entries: KairoHistoryEntry[];
  onClose: () => void;
  onSaveCheckpoint: () => void;
  onRestore: (entry: KairoHistoryEntry) => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  t,
  language,
  entries,
  onClose,
  onSaveCheckpoint,
  onRestore,
}) => {
  const formatTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(language === "pt-BR" ? "pt-BR" : "en-US", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="kairo-drawer-backdrop" onClick={onClose}>
      <aside className="kairo-boards-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="kairo-drawer-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <History size={18} color="var(--kairo-primary)" />
            <span style={{ fontWeight: 700, fontSize: 16 }}>
              {t.historyDrawer.title}
            </span>
          </div>
          <button
            type="button"
            className="kairo-icon-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <button
          type="button"
          className="kairo-btn-primary"
          style={{
            flex: "none",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            padding: "9px 12px",
            fontSize: 13,
          }}
          onClick={onSaveCheckpoint}
        >
          <Save size={15} />
          {t.historyDrawer.saveCheckpoint}
        </button>

        <div className="kairo-boards-list">
          {entries.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "28px 12px",
                fontSize: 13,
                color: "var(--kairo-text-muted)",
                lineHeight: 1.5,
              }}
            >
              {t.historyDrawer.empty}
            </div>
          )}

          {entries.map((entry) => (
            <div key={entry.id} className="kairo-board-item" style={{ cursor: "default" }}>
              <div
                className="kairo-board-swatch"
                style={{ background: entry.backgroundColor || "#f8fafc" }}
              />
              <div className="kairo-board-meta">
                <div className="kairo-board-meta-title">{entry.label}</div>
                <div className="kairo-board-meta-sub">
                  {formatTime(entry.createdAt)} • {entry.elementCount}{" "}
                  {t.boardsDrawer.elementsCount}
                </div>
              </div>
              <button
                type="button"
                className="kairo-btn-secondary"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "6px 9px",
                  flexShrink: 0,
                }}
                onClick={() => onRestore(entry)}
              >
                <RotateCcw size={13} />
                {t.historyDrawer.restore}
              </button>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
};
