import React, { useMemo, useRef, useState } from "react";
import {
  ArrowDownAZ,
  Clock,
  Copy,
  FolderOpen,
  HardDrive,
  LayoutGrid,
  LayoutTemplate,
  List,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { KairoBoardRecord } from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";

interface BoardsDrawerProps {
  t: TranslationDictionary;
  boards: KairoBoardRecord[];
  activeBoardId: string;
  onClose: () => void;
  onSelectBoard: (id: string) => void;
  onCreateBoard: () => void;
  onRenameBoard: (id: string, name: string) => void;
  onDuplicateBoard: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteBoard: (id: string) => void;
  onOpenTemplates: () => void;
  onImportBoard: () => void;
}

type MiniEl = {
  type?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  backgroundColor?: string;
  strokeColor?: string;
  isDeleted?: boolean;
};

function formatRelativeTime(iso: string, t: TranslationDictionary): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return t.boardsDrawer.justNow;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} ${t.boardsDrawer.minsAgo}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} ${t.boardsDrawer.hoursAgo}`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ${t.boardsDrawer.daysAgo}`;
  return new Date(ts).toLocaleDateString();
}

/** Miniature live SVG preview of the board's actual canvas elements & background color. */
const BoardMiniPreview: React.FC<{ board: KairoBoardRecord; compact?: boolean }> = ({
  board,
  compact = false,
}) => {
  const bg = board.backgroundColor || "#0f172a";
  const rawEls = Array.isArray(board.scene?.elements)
    ? (board.scene.elements as MiniEl[]).filter((e) => !e?.isDeleted && typeof e.x === "number")
    : [];
  const richEls = Array.isArray(board.richTexts) ? board.richTexts : [];

  const boxes = [
    ...rawEls.map((e) => ({
      x: e.x ?? 0,
      y: e.y ?? 0,
      w: Math.max(12, Math.abs(e.width ?? 40)),
      h: Math.max(10, Math.abs(e.height ?? 30)),
      fill:
        e.backgroundColor && e.backgroundColor !== "transparent"
          ? e.backgroundColor
          : e.type === "image"
            ? "#64748b"
            : "transparent",
      stroke: e.strokeColor && e.strokeColor !== "transparent" ? e.strokeColor : "#94a3b8",
      round: e.type === "ellipse" ? 999 : 3,
    })),
    ...richEls.map((rt) => ({
      x: rt.x,
      y: rt.y,
      w: Math.max(40, rt.width || 120),
      h: Math.max(16, (rt.fontSize || 20) * 1.4),
      fill:
        rt.backgroundColor && rt.backgroundColor !== "transparent"
          ? rt.backgroundColor
          : rt.color || "#94a3b8",
      stroke: "transparent",
      round: 2,
    })),
  ];

  const W = compact ? 56 : 160;
  const H = compact ? 42 : 84;
  const pad = compact ? 6 : 12;

  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const b of boxes) {
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.w > maxX) maxX = b.x + b.w;
    if (b.y + b.h > maxY) maxY = b.y + b.h;
  }
  const hasBoxes = boxes.length > 0 && Number.isFinite(minX);
  const spanW = hasBoxes ? Math.max(80, maxX - minX) : 100;
  const spanH = hasBoxes ? Math.max(60, maxY - minY) : 100;
  const scale = Math.min((W - pad * 2) / spanW, (H - pad * 2) / spanH);
  const offX = (W - spanW * scale) / 2 - (hasBoxes ? minX * scale : 0);
  const offY = (H - spanH * scale) / 2 - (hasBoxes ? minY * scale : 0);

  return (
    <div
      className={`kairo-board-thumb ${compact ? "compact" : ""}`}
      style={{ backgroundColor: bg }}
    >
      <svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern
            id={`grid-${board.id}-${compact ? "c" : "g"}`}
            width={compact ? 8 : 12}
            height={compact ? 8 : 12}
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1.5" cy="1.5" r="0.7" fill="rgba(148,163,184,0.22)" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill={`url(#grid-${board.id}-${compact ? "c" : "g"})`} />
        {boxes.slice(0, 40).map((b, idx) => (
          <rect
            key={idx}
            x={b.x * scale + offX}
            y={b.y * scale + offY}
            width={Math.max(3, b.w * scale)}
            height={Math.max(2.5, b.h * scale)}
            rx={b.round === 999 ? 999 : Math.min(3, b.round)}
            fill={b.fill === "transparent" ? "none" : b.fill}
            stroke={b.stroke === "transparent" ? "none" : b.stroke}
            strokeWidth={b.fill === "transparent" ? 1 : 0.5}
            opacity={0.92}
          />
        ))}
      </svg>
    </div>
  );
};

export const BoardsDrawer: React.FC<BoardsDrawerProps> = ({
  t,
  boards,
  activeBoardId,
  onClose,
  onSelectBoard,
  onCreateBoard,
  onRenameBoard,
  onDuplicateBoard,
  onToggleFavorite,
  onDeleteBoard,
  onOpenTemplates,
  onImportBoard,
}) => {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "favorites">("all");
  const [sortBy, setSortBy] = useState<"recent" | "name">("recent");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const renameInputRef = useRef<HTMLInputElement>(null);

  const favCount = useMemo(() => boards.filter((b) => b.favorite).length, [boards]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...boards]
      .filter((b) => {
        if (filter === "favorites" && !b.favorite) return false;
        if (q && !(b.name || t.untitledBoard).toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
        if (sortBy === "name") {
          return (a.name || t.untitledBoard).localeCompare(b.name || t.untitledBoard);
        }
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [boards, search, filter, sortBy, t.untitledBoard]);

  const startRename = (board: KairoBoardRecord) => {
    setRenamingId(board.id);
    setRenameDraft(board.name || t.untitledBoard);
    requestAnimationFrame(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    });
  };

  const commitRename = () => {
    if (!renamingId) return;
    onRenameBoard(renamingId, renameDraft);
    setRenamingId(null);
  };

  return (
    <div className="kairo-drawer-backdrop" onClick={onClose}>
      <aside className="kairo-boards-drawer" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="kairo-drawer-header">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div className="kairo-logo-badge">K</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, lineHeight: 1.2 }}>
                {t.boardsDrawer.title}
              </div>
              <div style={{ fontSize: 11, color: "var(--kairo-text-muted)", marginTop: 1 }}>
                {boards.length} {boards.length === 1 ? "board" : "boards"}
              </div>
            </div>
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

        {/* Quick Actions Row */}
        <div className="kairo-boards-quick-actions">
          <button
            type="button"
            className="kairo-btn-primary kairo-boards-new-btn"
            onClick={onCreateBoard}
          >
            <Plus size={16} />
            <span>{t.boardsDrawer.newBoard}</span>
          </button>
          <button
            type="button"
            className="kairo-boards-sec-btn"
            onClick={onOpenTemplates}
            title={t.boardsDrawer.templates}
          >
            <LayoutTemplate size={15} />
            <span>{t.boardsDrawer.templates}</span>
          </button>
          <button
            type="button"
            className="kairo-boards-sec-btn icon-only"
            onClick={onImportBoard}
            title={t.boardsDrawer.importBoard}
          >
            <FolderOpen size={15} />
          </button>
        </div>

        {/* Crisp fixed-height Search Bar */}
        <div className="kairo-boards-search-wrap">
          <Search size={14} className="kairo-boards-search-icon" />
          <input
            className="kairo-boards-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.boardsDrawer.searchPlaceholder}
          />
          {search && (
            <button
              type="button"
              className="kairo-boards-search-clear"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Filter + Sort + View Controls */}
        <div className="kairo-boards-controls-row">
          <div className="kairo-boards-tabs">
            <button
              type="button"
              className={`kairo-boards-tab ${filter === "all" ? "active" : ""}`}
              onClick={() => setFilter("all")}
            >
              {t.boardsDrawer.allBoards}
              <span className="kairo-boards-tab-badge">{boards.length}</span>
            </button>
            <button
              type="button"
              className={`kairo-boards-tab ${filter === "favorites" ? "active" : ""}`}
              onClick={() => setFilter("favorites")}
            >
              <Star size={11} fill={filter === "favorites" ? "currentColor" : "none"} />
              {t.boardsDrawer.favorites}
              <span className="kairo-boards-tab-badge">{favCount}</span>
            </button>
          </div>

          <div className="kairo-boards-view-tools">
            <button
              type="button"
              className="kairo-boards-mini-btn"
              onClick={() => setSortBy((s) => (s === "recent" ? "name" : "recent"))}
              title={sortBy === "recent" ? t.boardsDrawer.sortRecent : t.boardsDrawer.sortName}
            >
              {sortBy === "recent" ? <Clock size={14} /> : <ArrowDownAZ size={14} />}
            </button>
            <button
              type="button"
              className="kairo-boards-mini-btn"
              onClick={() => setViewMode((v) => (v === "list" ? "grid" : "list"))}
              title={viewMode === "list" ? t.boardsDrawer.viewGrid : t.boardsDrawer.viewList}
            >
              {viewMode === "list" ? <LayoutGrid size={14} /> : <List size={14} />}
            </button>
          </div>
        </div>

        {/* Boards List / Grid */}
        <div className={`kairo-boards-list ${viewMode === "grid" ? "grid-mode" : ""}`}>
          {filtered.length === 0 && (
            <div className="kairo-boards-empty">
              <LayoutGrid size={26} style={{ opacity: 0.35 }} />
              <span>{t.boardsDrawer.empty}</span>
            </div>
          )}

          {filtered.map((board) => {
            const isActive = board.id === activeBoardId;
            const isRenaming = renamingId === board.id;
            const exCount = Array.isArray(board.scene?.elements)
              ? board.scene.elements.filter((el) => !(el as { isDeleted?: boolean })?.isDeleted)
                  .length
              : 0;
            const rtCount = Array.isArray(board.richTexts) ? board.richTexts.length : 0;
            const elemCount = exCount + rtCount;
            const relTime = formatRelativeTime(board.updatedAt, t);

            return (
              <div
                key={board.id}
                className={`kairo-board-item ${viewMode === "grid" ? "grid-card" : ""} ${isActive ? "active" : ""}`}
                onClick={() => {
                  if (!isRenaming) onSelectBoard(board.id);
                }}
              >
                <BoardMiniPreview board={board} compact={viewMode === "list"} />

                <div className="kairo-board-meta">
                  <div className="kairo-board-title-row">
                    {isRenaming ? (
                      <input
                        ref={renameInputRef}
                        className="kairo-board-rename-input"
                        value={renameDraft}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onBlur={commitRename}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === "Enter") commitRename();
                          if (e.key === "Escape") setRenamingId(null);
                        }}
                      />
                    ) : (
                      <div
                        className="kairo-board-meta-title"
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          startRename(board);
                        }}
                        title={board.name || t.untitledBoard}
                        style={{ display: "flex", alignItems: "center", gap: 6 }}
                      >
                        {board.icon &&
                          (board.icon.startsWith("data:image/") ? (
                            <img
                              src={board.icon}
                              alt=""
                              style={{
                                width: 18,
                                height: 18,
                                borderRadius: 4,
                                objectFit: "cover",
                                flexShrink: 0,
                              }}
                            />
                          ) : (
                            <span style={{ fontSize: 15, lineHeight: 1, flexShrink: 0 }}>
                              {board.icon}
                            </span>
                          ))}
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                          {board.name || t.untitledBoard}
                        </span>
                      </div>
                    )}
                    {isActive && !isRenaming && (
                      <span className="kairo-board-active-pill">{t.boardsDrawer.activeBadge}</span>
                    )}
                  </div>
                  <div className="kairo-board-meta-sub">
                    <span>
                      {elemCount} {t.boardsDrawer.elementsCount}
                    </span>
                    {relTime && (
                      <>
                        <span className="kairo-board-dot">·</span>
                        <span>{relTime}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="kairo-board-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className={`kairo-boards-act-btn ${board.favorite ? "fav-on" : ""}`}
                    onClick={() => onToggleFavorite(board.id)}
                    title={t.boardsDrawer.favorites}
                  >
                    <Star
                      size={13}
                      fill={board.favorite ? "#f59e0b" : "none"}
                      color={board.favorite ? "#f59e0b" : "currentColor"}
                    />
                  </button>
                  <button
                    type="button"
                    className="kairo-boards-act-btn"
                    onClick={() => startRename(board)}
                    title={t.boardsDrawer.rename}
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    className="kairo-boards-act-btn"
                    onClick={() => onDuplicateBoard(board.id)}
                    title={t.boardsDrawer.duplicate}
                  >
                    <Copy size={13} />
                  </button>
                  {boards.length > 1 && (
                    <button
                      type="button"
                      className="kairo-boards-act-btn danger"
                      onClick={() => onDeleteBoard(board.id)}
                      title={t.boardsDrawer.delete}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Local-first footer */}
        <div className="kairo-boards-footer">
          <HardDrive size={13} style={{ color: "#22c55e", flexShrink: 0 }} />
          <span>{t.boardsDrawer.savedLocally}</span>
        </div>
      </aside>
    </div>
  );
};
