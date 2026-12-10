import React, { useMemo, useState } from "react";
import { Copy, Plus, Star, Trash2, X } from "lucide-react";
import type { KairoBoardRecord } from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";

interface BoardsDrawerProps {
  t: TranslationDictionary;
  boards: KairoBoardRecord[];
  activeBoardId: string;
  onClose: () => void;
  onSelectBoard: (id: string) => void;
  onCreateBoard: () => void;
  onDuplicateBoard: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteBoard: (id: string) => void;
}

export const BoardsDrawer: React.FC<BoardsDrawerProps> = ({
  t,
  boards,
  activeBoardId,
  onClose,
  onSelectBoard,
  onCreateBoard,
  onDuplicateBoard,
  onToggleFavorite,
  onDeleteBoard,
}) => {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "favorites">("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...boards]
      .filter((b) => {
        if (filter === "favorites" && !b.favorite) return false;
        if (q && !b.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [boards, search, filter]);

  return (
    <div className="kairo-drawer-backdrop" onClick={onClose}>
      <aside className="kairo-boards-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="kairo-drawer-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div className="kairo-logo-badge">K</div>
            <span style={{ fontWeight: 700, fontSize: 16 }}>
              {t.boardsDrawer.title}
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
          onClick={onCreateBoard}
        >
          <Plus size={16} />
          {t.boardsDrawer.newBoard}
        </button>

        <input
          className="kairo-modal-search"
          style={{ maxWidth: "none", width: "100%" }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.boardsDrawer.searchPlaceholder}
        />

        <div className="kairo-segmented" style={{ gridTemplateColumns: "1fr 1fr", padding: 0 }}>
          <button
            type="button"
            className={`kairo-seg-btn ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            {t.boardsDrawer.allBoards} ({boards.length})
          </button>
          <button
            type="button"
            className={`kairo-seg-btn ${filter === "favorites" ? "active" : ""}`}
            onClick={() => setFilter("favorites")}
          >
            {t.boardsDrawer.favorites} ({boards.filter((b) => b.favorite).length})
          </button>
        </div>

        <div className="kairo-boards-list">
          {filtered.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "28px 12px",
                fontSize: 13,
                color: "var(--kairo-text-muted)",
              }}
            >
              {t.boardsDrawer.empty}
            </div>
          )}

          {filtered.map((board) => {
            const isActive = board.id === activeBoardId;
            const elemCount = Array.isArray(board.scene?.elements)
              ? board.scene.elements.filter(
                  (el) => !(el as { isDeleted?: boolean })?.isDeleted
                ).length
              : 0;
            return (
              <div
                key={board.id}
                className={`kairo-board-item ${isActive ? "active" : ""}`}
                onClick={() => onSelectBoard(board.id)}
              >
                <div
                  className="kairo-board-swatch"
                  style={{ background: board.backgroundColor || "#f8fafc" }}
                />
                <div className="kairo-board-meta">
                  <div className="kairo-board-meta-title">
                    {board.name || t.untitledBoard}
                  </div>
                  <div className="kairo-board-meta-sub">
                    {elemCount} {t.boardsDrawer.elementsCount}
                  </div>
                </div>
                <div
                  className="kairo-board-actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className="kairo-icon-btn"
                    style={{ width: 28, height: 28 }}
                    onClick={() => onToggleFavorite(board.id)}
                    title={t.boardsDrawer.favorites}
                  >
                    <Star
                      size={14}
                      fill={board.favorite ? "#f59e0b" : "none"}
                      color={board.favorite ? "#f59e0b" : "currentColor"}
                    />
                  </button>
                  <button
                    type="button"
                    className="kairo-icon-btn"
                    style={{ width: 28, height: 28 }}
                    onClick={() => onDuplicateBoard(board.id)}
                    title={t.boardsDrawer.duplicate}
                  >
                    <Copy size={14} />
                  </button>
                  {boards.length > 1 && (
                    <button
                      type="button"
                      className="kairo-icon-btn"
                      style={{ width: 28, height: 28, color: "var(--kairo-danger)" }}
                      onClick={() => onDeleteBoard(board.id)}
                      title={t.boardsDrawer.delete}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
};
