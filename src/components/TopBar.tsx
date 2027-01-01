import React, { useState, useRef, useEffect } from "react";
import {
  MoreVertical,
  Upload,
  FilePlus,
  FolderOpen,
  FolderKanban,
  Save,
  FileText,
  Image as ImageIcon,
  Trash2,
  Globe,
  Grid3X3,
  Palette,
  PaintBucket,
  PanelLeft,
  Sun,
  Moon,
  Maximize2,
  Minus,
  Plus,
  Map,
  ChevronRight,
  SlidersHorizontal,
  Eye,
  Pencil,
  Copy,
  Undo2,
  Redo2,
  LayoutDashboard,
  History,
  BookmarkPlus,
  Search,
  Presentation,
  SmilePlus,
  Magnet,
  MessageSquare,
  Ruler,
  GitBranch,
  Minimize2,
  Mouse,
  Laptop,
  Shuffle,
  AlignCenterHorizontal,
} from "lucide-react";
import { BoardIconPicker } from "./BoardIconPicker";
import type {
  GridStyle,
  InputNavigationMode,
  Language,
  ToolbarPosition,
  UiTheme,
} from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";

interface TopBarProps {
  t: TranslationDictionary;
  boardName: string;
  onBoardNameChange: (name: string) => void;
  boardIcon?: string;
  onBoardIconChange: (icon: string | undefined) => void;
  onStartCaptureIcon: () => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  gridStyle: GridStyle;
  onGridStyleChange: (style: GridStyle) => void;
  gridSize: number;
  onGridSizeChange: (size: number) => void;
  backgroundColor: string;
  onBackgroundColorChange: (color: string) => void;
  toolbarPosition: ToolbarPosition;
  onToolbarPositionChange: (pos: ToolbarPosition) => void;
  toolbarScale: number;
  onToolbarScaleChange: (scale: number) => void;
  showToolDescriptions: boolean;
  onToggleDescriptions: () => void;
  uiTheme: UiTheme;
  onToggleUiTheme: () => void;
  onSetUiTheme: (theme: UiTheme) => void;
  zoomPercent: number;
  onResetZoom: () => void;
  onFitToScreen: () => void;
  onZoomBy: (factor: number) => void;
  minimapOpen: boolean;
  onToggleMinimap: () => void;
  snapToGrid: boolean;
  onToggleSnapToGrid: () => void;
  showComments: boolean;
  onToggleShowComments: () => void;
  showObjectDimensions: boolean;
  onToggleShowObjectDimensions: () => void;
  showUndoRedo: boolean;
  onToggleShowUndoRedo: () => void;
  showConnectors: boolean;
  onToggleShowConnectors: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  alignObjects: boolean;
  onToggleAlignObjects: () => void;
  inputMode: InputNavigationMode;
  onInputModeChange: (mode: InputNavigationMode) => void;
  searchOpen: boolean;
  onToggleSearch: () => void;
  slidesOpen: boolean;
  slidesCount: number;
  onToggleSlides: () => void;
  onOpenBoards: () => void;
  onOpenHistory: () => void;
  onNewBoard: () => void;
  onDuplicateActiveBoard: () => void;
  onSaveAsTemplate: () => void;
  onClearBoard: () => void;
  onImportKairo: () => void;
  onSaveKairo: () => void;
  onExportPdf: () => void;
  onExportPng: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

const BG_COLOR_OPTIONS = (t: TranslationDictionary) => [
  { hex: "#ffffff", label: t.menu.bgColors.white, border: "#cbd5e1" },
  { hex: "#f8fafc", label: t.menu.bgColors.lightGray, border: "#cbd5e1" },
  { hex: "#64748b", label: t.menu.bgColors.gray, border: "#475569" },
  { hex: "#161616", label: t.menu.bgColors.darkGray, border: "#2e2e2e" },
  { hex: "#000000", label: t.menu.bgColors.black, border: "#334155" },
  { hex: "#e0f2fe", label: t.menu.bgColors.lightBlue, border: "#7dd3fc" },
  { hex: "#e0e7ff", label: t.menu.bgColors.lilac, border: "#a5b4fc" },
  { hex: "#f3e8ff", label: t.menu.bgColors.lightViolet, border: "#d8b4fe" },
  { hex: "#fce7f3", label: t.menu.bgColors.lightPink, border: "#f9a8d4" },
  { hex: "#fef9c3", label: t.menu.bgColors.lightYellow, border: "#fde047" },
  { hex: "#dcfce7", label: t.menu.bgColors.lightGreen, border: "#86efac" },
];

type MainSubmenu = "board" | "edit" | "view" | "prefs" | null;

export const TopBar: React.FC<TopBarProps> = ({
  t,
  boardName,
  onBoardNameChange,
  boardIcon,
  onBoardIconChange,
  onStartCaptureIcon,
  language,
  onLanguageChange,
  gridStyle,
  onGridStyleChange,
  gridSize,
  onGridSizeChange,
  backgroundColor,
  onBackgroundColorChange,
  toolbarPosition,
  onToolbarPositionChange,
  toolbarScale,
  onToolbarScaleChange,
  showToolDescriptions,
  onToggleDescriptions,
  uiTheme,
  onToggleUiTheme,
  onSetUiTheme,
  zoomPercent,
  onResetZoom,
  onFitToScreen,
  onZoomBy,
  minimapOpen,
  onToggleMinimap,
  snapToGrid,
  onToggleSnapToGrid,
  showComments,
  onToggleShowComments,
  showObjectDimensions,
  onToggleShowObjectDimensions,
  showUndoRedo,
  onToggleShowUndoRedo,
  showConnectors,
  onToggleShowConnectors,
  isFullscreen,
  onToggleFullscreen,
  alignObjects,
  onToggleAlignObjects,
  inputMode,
  onInputModeChange,
  searchOpen,
  onToggleSearch,
  slidesOpen,
  slidesCount,
  onToggleSlides,
  onOpenBoards,
  onOpenHistory,
  onNewBoard,
  onDuplicateActiveBoard,
  onSaveAsTemplate,
  onClearBoard,
  onImportKairo,
  onSaveKairo,
  onExportPdf,
  onExportPng,
  onUndo,
  onRedo,
}) => {
  void toolbarScale;
  void onToolbarScaleChange;
  void showToolDescriptions;
  void onToggleDescriptions;

  const [openMenu, setOpenMenu] = useState<"main" | "export" | "icon" | null>(null);
  const [activeSub, setActiveSub] = useState<MainSubmenu>("board");
  const [showBgSub, setShowBgSub] = useState(false);
  const [prefsSub, setPrefsSub] = useState<"input" | "appearance" | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setShowBgSub(false);
        setPrefsSub(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const closeAll = () => {
    setOpenMenu(null);
    setShowBgSub(false);
    setPrefsSub(null);
  };
  const bgOptions = BG_COLOR_OPTIONS(t);
  const isImageIcon = Boolean(boardIcon && boardIcon.startsWith("data:image/"));

  return (
    <>
      <div className="kairo-topbar-left" ref={wrapperRef}>
        <button
          type="button"
          className="kairo-logo-badge"
          style={{ border: "none", cursor: "pointer" }}
          onClick={onOpenBoards}
          title={t.menu.myBoards}
        >
          K
        </button>
        <button
          type="button"
          className="kairo-icon-btn"
          onClick={onOpenBoards}
          title={t.menu.myBoards}
        >
          <FolderKanban size={18} />
        </button>

        <div style={{ position: "relative" }}>
          <button
            type="button"
            className={`kairo-board-icon-btn ${openMenu === "icon" ? "active" : ""}`}
            onClick={() => setOpenMenu(openMenu === "icon" ? null : "icon")}
            title={t.menu.chooseIcon}
            aria-label={t.menu.chooseIcon}
          >
            {isImageIcon ? (
              <img src={boardIcon} alt="" className="kairo-board-icon-img" />
            ) : boardIcon ? (
              <span className="kairo-board-icon-emoji">{boardIcon}</span>
            ) : (
              <SmilePlus size={17} />
            )}
          </button>
          {openMenu === "icon" && (
            <BoardIconPicker
              t={t}
              language={language}
              currentIcon={boardIcon}
              onSelectIcon={onBoardIconChange}
              onStartCapture={onStartCaptureIcon}
              onClose={() => setOpenMenu(null)}
            />
          )}
        </div>

        <input
          className="kairo-board-title"
          value={boardName}
          onChange={(e) => onBoardNameChange(e.target.value)}
          placeholder={t.untitledBoard}
          aria-label="Board name"
        />

        <div style={{ position: "relative" }}>
          <button
            type="button"
            className={`kairo-icon-btn ${openMenu === "main" ? "active" : ""}`}
            onClick={() => {
              setOpenMenu(openMenu === "main" ? null : "main");
              setActiveSub("board");
            }}
            title={t.menu.mainMenu}
          >
            <MoreVertical size={19} />
          </button>

          {openMenu === "main" && (
            <div className="kairo-dropdown" style={{ minWidth: 235 }}>
              <button
                type="button"
                className={`kairo-dropdown-item ${activeSub === "board" ? "active" : ""}`}
                onMouseEnter={() => setActiveSub("board")}
                onClick={() => setActiveSub("board")}
              >
                <span className="kairo-dropdown-item-left">
                  <LayoutDashboard size={18} /> {t.menu.board}
                </span>
                <ChevronRight size={16} />
              </button>

              <button
                type="button"
                className={`kairo-dropdown-item ${activeSub === "edit" ? "active" : ""}`}
                onMouseEnter={() => setActiveSub("edit")}
                onClick={() => setActiveSub("edit")}
              >
                <span className="kairo-dropdown-item-left">
                  <Pencil size={18} /> {t.menu.edit}
                </span>
                <ChevronRight size={16} />
              </button>

              <button
                type="button"
                className={`kairo-dropdown-item ${activeSub === "view" ? "active" : ""}`}
                onMouseEnter={() => setActiveSub("view")}
                onClick={() => setActiveSub("view")}
              >
                <span className="kairo-dropdown-item-left">
                  <Eye size={18} /> {t.menu.view}
                </span>
                <ChevronRight size={16} />
              </button>

              <button
                type="button"
                className={`kairo-dropdown-item ${activeSub === "prefs" ? "active" : ""}`}
                onMouseEnter={() => setActiveSub("prefs")}
                onClick={() => setActiveSub("prefs")}
              >
                <span className="kairo-dropdown-item-left">
                  <SlidersHorizontal size={18} /> {t.menu.preferences}
                </span>
                <ChevronRight size={16} />
              </button>

              {/* Submenu: Board */}
              {activeSub === "board" && (
                <div className="kairo-dropdown-sub" style={{ minWidth: 275 }}>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onMouseEnter={() => setShowBgSub(false)}
                    onClick={() => {
                      closeAll();
                      onNewBoard();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <FilePlus size={18} /> {t.menu.newBoard}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onMouseEnter={() => setShowBgSub(false)}
                    onClick={() => {
                      closeAll();
                      onDuplicateActiveBoard();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Copy size={18} /> {t.menu.duplicateBoard}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onMouseEnter={() => setShowBgSub(false)}
                    onClick={() => {
                      closeAll();
                      onSaveAsTemplate();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <BookmarkPlus size={18} /> {t.menu.saveAsTemplate}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onMouseEnter={() => setShowBgSub(false)}
                    onClick={() => {
                      closeAll();
                      onImportKairo();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <FolderOpen size={18} /> {t.menu.openFile}
                    </span>
                  </button>

                  <div className="kairo-divider" />

                  <div style={{ position: "relative" }}>
                    <button
                      type="button"
                      className={`kairo-dropdown-item ${showBgSub ? "active" : ""}`}
                      onMouseEnter={() => setShowBgSub(true)}
                      onClick={() => setShowBgSub((v) => !v)}
                    >
                      <span className="kairo-dropdown-item-left">
                        <PaintBucket size={18} /> {t.menu.boardTheme}
                      </span>
                      <ChevronRight size={16} />
                    </button>

                    {showBgSub && (
                      <div
                        className="kairo-dropdown-sub"
                        style={{
                          minWidth: 270,
                          maxHeight: "76vh",
                          overflowY: "auto",
                        }}
                      >
                        <div className="kairo-dropdown-section">{t.menu.themeSection}</div>

                        <button
                          type="button"
                          className={`kairo-dropdown-item ${
                            (uiTheme === "dark" && backgroundColor.toLowerCase() === "#161616") ||
                            (uiTheme === "light" && backgroundColor.toLowerCase() === "#f8fafc")
                              ? "active"
                              : ""
                          }`}
                          onClick={() => {
                            onBackgroundColorChange(uiTheme === "dark" ? "#161616" : "#f8fafc");
                          }}
                        >
                          <span className="kairo-dropdown-item-left">
                            <span className="kairo-theme-split-dot" />
                            <span>{t.menu.followSystemTheme}</span>
                          </span>
                        </button>

                        <button
                          type="button"
                          className={`kairo-dropdown-item ${
                            uiTheme === "light" && backgroundColor.toLowerCase() === "#f8fafc"
                              ? "active"
                              : ""
                          }`}
                          onClick={() => {
                            onSetUiTheme("light");
                            onBackgroundColorChange("#f8fafc");
                          }}
                        >
                          <span className="kairo-dropdown-item-left">
                            <span
                              className="kairo-theme-color-dot"
                              style={{ background: "#f8fafc", borderColor: "#cbd5e1" }}
                            />
                            <span>{t.menu.themeLight}</span>
                          </span>
                        </button>

                        <button
                          type="button"
                          className={`kairo-dropdown-item ${
                            uiTheme === "dark" && backgroundColor.toLowerCase() === "#161616"
                              ? "active"
                              : ""
                          }`}
                          onClick={() => {
                            onSetUiTheme("dark");
                            onBackgroundColorChange("#161616");
                          }}
                        >
                          <span className="kairo-dropdown-item-left">
                            <span
                              className="kairo-theme-color-dot"
                              style={{ background: "#161616", borderColor: "#3f3f46" }}
                            />
                            <span>{t.menu.themeDark}</span>
                          </span>
                        </button>

                        <div className="kairo-divider" />
                        <div className="kairo-dropdown-section">{t.menu.bgColorsSection}</div>

                        {bgOptions.map((opt) => {
                          const selected =
                            backgroundColor.toLowerCase() === opt.hex.toLowerCase();
                          return (
                            <button
                              key={opt.hex}
                              type="button"
                              className={`kairo-dropdown-item ${selected ? "active" : ""}`}
                              onClick={() => onBackgroundColorChange(opt.hex)}
                            >
                              <span className="kairo-dropdown-item-left">
                                <span
                                  className="kairo-theme-color-dot"
                                  style={{
                                    background: opt.hex,
                                    borderColor: selected ? "var(--kairo-primary)" : opt.border,
                                    boxShadow: selected
                                      ? "0 0 0 2px rgba(79, 70, 229, 0.25)"
                                      : "none",
                                  }}
                                />
                                <span>{opt.label}</span>
                              </span>
                            </button>
                          );
                        })}

                        <div className="kairo-divider" />

                        <label
                          className="kairo-dropdown-item"
                          style={{ cursor: "pointer" }}
                        >
                          <span className="kairo-dropdown-item-left">
                            <Palette size={18} /> {t.menu.customColor}
                          </span>
                          <input
                            type="color"
                            value={backgroundColor}
                            onChange={(e) => onBackgroundColorChange(e.target.value)}
                            style={{
                              width: 44,
                              height: 24,
                              border: "1px solid var(--kairo-border)",
                              borderRadius: 6,
                              padding: 0,
                              background: "transparent",
                              cursor: "pointer",
                            }}
                            title={t.menu.customColor}
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onMouseEnter={() => setShowBgSub(false)}
                    onClick={() => {
                      closeAll();
                      onOpenHistory();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <History size={18} /> {t.menu.history}
                    </span>
                  </button>

                  <div className="kairo-divider" />

                  <button
                    type="button"
                    className="kairo-dropdown-item danger"
                    onMouseEnter={() => setShowBgSub(false)}
                    onClick={() => {
                      closeAll();
                      onClearBoard();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Trash2 size={18} /> {t.menu.clearBoard}
                    </span>
                  </button>
                </div>
              )}

              {/* Submenu: Edit */}
              {activeSub === "edit" && (
                <div className="kairo-dropdown-sub" style={{ minWidth: 235 }}>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() => {
                      onUndo();
                      closeAll();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Undo2 size={18} /> {t.tools.undo.name}
                    </span>
                    <span className="kairo-dropdown-kbd">Ctrl+Z</span>
                  </button>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() => {
                      onRedo();
                      closeAll();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Redo2 size={18} /> {t.tools.redo.name}
                    </span>
                    <span className="kairo-dropdown-kbd">Ctrl+Y</span>
                  </button>
                </div>
              )}

              {/* Submenu: View */}
              {activeSub === "view" && (
                <div className="kairo-dropdown-sub" style={{ minWidth: 300 }}>
                  <div className="kairo-dropdown-section">
                    <Grid3X3 size={13} style={{ verticalAlign: "middle", marginRight: 6 }} />
                    {t.menu.gridStyle}
                  </div>
                  <div className="kairo-grid-cards">
                    {(["none", "lines", "dots"] as GridStyle[]).map((style) => {
                      const shortLabel =
                        style === "none"
                          ? t.menu.gridNone
                          : style === "lines"
                          ? language === "pt-BR"
                            ? "Linhas"
                            : "Lines"
                          : language === "pt-BR"
                          ? "Pontos"
                          : "Dots";
                      return (
                        <button
                          key={style}
                          type="button"
                          className={`kairo-grid-card ${gridStyle === style ? "active" : ""}`}
                          onClick={() => onGridStyleChange(style)}
                          title={
                            style === "none"
                              ? t.menu.gridNone
                              : style === "lines"
                              ? t.menu.gridLines
                              : t.menu.gridDots
                          }
                        >
                          <svg
                            width="36"
                            height="24"
                            viewBox="0 0 36 24"
                            fill="none"
                            aria-hidden="true"
                          >
                            <rect
                              x="1"
                              y="1"
                              width="34"
                              height="22"
                              rx="4.5"
                              stroke="currentColor"
                              strokeOpacity="0.35"
                              strokeWidth="1.3"
                            />
                            {style === "lines" && (
                              <g stroke="currentColor" strokeOpacity="0.7" strokeWidth="1">
                                <path d="M12 1.5v21M24 1.5v21M1.5 8.5h33M1.5 15.5h33" />
                              </g>
                            )}
                            {style === "dots" && (
                              <g fill="currentColor" fillOpacity="0.82">
                                <circle cx="9" cy="7.5" r="1.25" />
                                <circle cx="18" cy="7.5" r="1.25" />
                                <circle cx="27" cy="7.5" r="1.25" />
                                <circle cx="9" cy="12" r="1.25" />
                                <circle cx="18" cy="12" r="1.25" />
                                <circle cx="27" cy="12" r="1.25" />
                                <circle cx="9" cy="16.5" r="1.25" />
                                <circle cx="18" cy="16.5" r="1.25" />
                                <circle cx="27" cy="16.5" r="1.25" />
                              </g>
                            )}
                          </svg>
                          <span>{shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>

                  {gridStyle !== "none" && (
                    <div style={{ padding: "2px 10px 8px" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 6,
                          fontSize: 12,
                          fontWeight: 600,
                          color: "var(--kairo-text-muted)",
                        }}
                      >
                        <span>{t.menu.gridSize}</span>
                        <span className="kairo-et-popover-badge">{gridSize}px</span>
                      </div>
                      <input
                        type="range"
                        className="kairo-et-range"
                        min={16}
                        max={96}
                        step={4}
                        value={gridSize}
                        onChange={(e) => onGridSizeChange(Number(e.target.value))}
                        style={{ width: "100%" }}
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={onToggleSnapToGrid}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Magnet size={18} /> {t.menu.snapToGrid}
                    </span>
                    <span className={`kairo-switch ${snapToGrid ? "on" : ""}`} />
                  </button>

                  <div className="kairo-divider" />

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={onToggleShowComments}
                  >
                    <span className="kairo-dropdown-item-left">
                      <MessageSquare size={18} /> {t.menu.showComments}
                    </span>
                    <span className={`kairo-switch ${showComments ? "on" : ""}`} />
                  </button>

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={onToggleShowObjectDimensions}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Ruler size={18} /> {t.menu.objectDimensions}
                    </span>
                    <span className={`kairo-switch ${showObjectDimensions ? "on" : ""}`} />
                  </button>

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={onToggleShowUndoRedo}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Undo2 size={18} /> {t.menu.undoRedoControls}
                    </span>
                    <span className={`kairo-switch ${showUndoRedo ? "on" : ""}`} />
                  </button>

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={onToggleShowConnectors}
                  >
                    <span className="kairo-dropdown-item-left">
                      <GitBranch size={18} /> {t.menu.showConnectors}
                    </span>
                    <span className={`kairo-switch ${showConnectors ? "on" : ""}`} />
                  </button>

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={onToggleMinimap}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Map size={18} /> {t.menu.minimap}
                    </span>
                    <span className={`kairo-switch ${minimapOpen ? "on" : ""}`} />
                  </button>

                  <div className="kairo-divider" />

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() => {
                      onToggleFullscreen();
                      closeAll();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                      {isFullscreen ? t.menu.exitFullscreen : t.menu.fullscreenMode}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() => {
                      onFitToScreen();
                      closeAll();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Maximize2 size={18} /> {t.menu.fitToScreen.replace(/\s*\(Shift\+1\)/i, "")}
                    </span>
                    <span className="kairo-dropdown-kbd">Shift+1</span>
                  </button>

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={onToggleUiTheme}
                  >
                    <span className="kairo-dropdown-item-left">
                      {uiTheme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
                      {t.menu.uiTheme}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "var(--kairo-primary)" }}>
                      {uiTheme === "dark" ? t.menu.themeDark : t.menu.themeLight}
                    </span>
                  </button>
                </div>
              )}

              {/* Submenu: Preferences */}
              {activeSub === "prefs" && (
                <div className="kairo-dropdown-sub" style={{ minWidth: 285 }}>
                  <div style={{ position: "relative" }}>
                    <button
                      type="button"
                      className={`kairo-dropdown-item ${prefsSub === "input" ? "active" : ""}`}
                      onMouseEnter={() => setPrefsSub("input")}
                      onClick={() => setPrefsSub((v) => (v === "input" ? null : "input"))}
                    >
                      <span className="kairo-dropdown-item-left">
                        <Shuffle size={18} /> {t.menu.mouseOrTrackpad}
                      </span>
                      <ChevronRight size={16} />
                    </button>

                    {prefsSub === "input" && (
                      <div className="kairo-dropdown-sub" style={{ minWidth: 230 }}>
                        {(
                          [
                            { id: "auto", label: t.menu.inputAuto, icon: <Shuffle size={17} /> },
                            { id: "mouse", label: t.menu.inputMouse, icon: <Mouse size={17} /> },
                            { id: "trackpad", label: t.menu.inputTrackpad, icon: <Laptop size={17} /> },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`kairo-dropdown-item ${inputMode === opt.id ? "active" : ""}`}
                            onClick={() => onInputModeChange(opt.id)}
                          >
                            <span className="kairo-dropdown-item-left">
                              {opt.icon}
                              <span>{opt.label}</span>
                            </span>
                            <span className={`kairo-radio ${inputMode === opt.id ? "on" : ""}`} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onMouseEnter={() => setPrefsSub(null)}
                    onClick={onToggleAlignObjects}
                  >
                    <span className="kairo-dropdown-item-left">
                      <AlignCenterHorizontal size={18} /> {t.menu.alignObjects}
                    </span>
                    <span className={`kairo-switch ${alignObjects ? "on" : ""}`} />
                  </button>

                  <div className="kairo-divider" />

                  <div style={{ position: "relative" }}>
                    <button
                      type="button"
                      className={`kairo-dropdown-item ${prefsSub === "appearance" ? "active" : ""}`}
                      onMouseEnter={() => setPrefsSub("appearance")}
                      onClick={() =>
                        setPrefsSub((v) => (v === "appearance" ? null : "appearance"))
                      }
                    >
                      <span className="kairo-dropdown-item-left">
                        {uiTheme === "dark" ? <Moon size={18} /> : <Sun size={18} />}
                        {t.menu.appearance}
                      </span>
                      <ChevronRight size={16} />
                    </button>

                    {prefsSub === "appearance" && (
                      <div className="kairo-dropdown-sub" style={{ minWidth: 205 }}>
                        <button
                          type="button"
                          className={`kairo-dropdown-item ${uiTheme === "light" ? "active" : ""}`}
                          onClick={() => onSetUiTheme("light")}
                        >
                          <span className="kairo-dropdown-item-left">
                            <Sun size={17} /> {t.menu.themeLight}
                          </span>
                          <span className={`kairo-radio ${uiTheme === "light" ? "on" : ""}`} />
                        </button>
                        <button
                          type="button"
                          className={`kairo-dropdown-item ${uiTheme === "dark" ? "active" : ""}`}
                          onClick={() => onSetUiTheme("dark")}
                        >
                          <span className="kairo-dropdown-item-left">
                            <Moon size={17} /> {t.menu.themeDark}
                          </span>
                          <span className={`kairo-radio ${uiTheme === "dark" ? "on" : ""}`} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="kairo-divider" />

                  <div
                    className="kairo-dropdown-section"
                    onMouseEnter={() => setPrefsSub(null)}
                  >
                    <PanelLeft size={13} style={{ verticalAlign: "middle", marginRight: 6 }} />
                    {t.menu.toolbarPosition}
                  </div>
                  <div className="kairo-pos-grid" onMouseEnter={() => setPrefsSub(null)}>
                    {(["left", "right", "top", "bottom"] as ToolbarPosition[]).map((pos) => {
                      const label =
                        pos === "left"
                          ? t.menu.posLeft
                          : pos === "right"
                          ? t.menu.posRight
                          : pos === "top"
                          ? t.menu.posTop
                          : t.menu.posBottom;
                      return (
                        <button
                          key={pos}
                          type="button"
                          className={`kairo-pos-card ${toolbarPosition === pos ? "active" : ""}`}
                          onClick={() => onToolbarPositionChange(pos)}
                          title={label}
                        >
                          <svg
                            width="26"
                            height="20"
                            viewBox="0 0 26 20"
                            fill="none"
                            aria-hidden="true"
                          >
                            <rect
                              x="1"
                              y="1"
                              width="24"
                              height="18"
                              rx="4"
                              stroke="currentColor"
                              strokeOpacity="0.4"
                              strokeWidth="1.4"
                            />
                            {pos === "left" && (
                              <rect x="3.5" y="4" width="3.2" height="12" rx="1.6" fill="currentColor" />
                            )}
                            {pos === "right" && (
                              <rect x="19.3" y="4" width="3.2" height="12" rx="1.6" fill="currentColor" />
                            )}
                            {pos === "top" && (
                              <rect x="6" y="3.5" width="14" height="3.2" rx="1.6" fill="currentColor" />
                            )}
                            {pos === "bottom" && (
                              <rect x="6" y="13.3" width="14" height="3.2" rx="1.6" fill="currentColor" />
                            )}
                          </svg>
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="kairo-divider" />

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onMouseEnter={() => setPrefsSub(null)}
                    onClick={() =>
                      onLanguageChange(language === "pt-BR" ? "en" : "pt-BR")
                    }
                  >
                    <span className="kairo-dropdown-item-left">
                      <Globe size={18} /> {t.menu.language}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "var(--kairo-primary)" }}>
                      {language === "pt-BR" ? "PT-BR" : "EN"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div style={{ position: "relative" }}>
          <button
            type="button"
            className={`kairo-icon-btn ${openMenu === "export" ? "active" : ""}`}
            onClick={() => setOpenMenu(openMenu === "export" ? null : "export")}
            title={t.menu.exportMenu}
          >
            <Upload size={18} />
          </button>

          {openMenu === "export" && (
            <div className="kairo-dropdown" style={{ minWidth: 240 }}>
              <button
                type="button"
                className="kairo-dropdown-item"
                onClick={() => {
                  closeAll();
                  onSaveKairo();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <Save size={18} /> {t.menu.saveKairo}
                </span>
              </button>
              <button
                type="button"
                className="kairo-dropdown-item"
                onClick={() => {
                  closeAll();
                  onExportPdf();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <FileText size={18} /> {t.menu.exportPdf}
                </span>
              </button>
              <button
                type="button"
                className="kairo-dropdown-item"
                onClick={() => {
                  closeAll();
                  onExportPng();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <ImageIcon size={18} /> {t.menu.exportPng}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="kairo-topbar-right">
        <span className="kairo-saved-indicator" title={t.savedLocally} aria-label={t.savedLocally}>
          <span className="kairo-saved-dot" />
        </span>
        <button
          type="button"
          className={`kairo-icon-btn kairo-slides-toggle-btn ${slidesOpen ? "active" : ""}`}
          onClick={onToggleSlides}
          title={t.slides.buttonTitle}
        >
          <Presentation size={15} />
          {slidesCount > 0 && <span className="kairo-slides-dot-badge">{slidesCount}</span>}
        </button>
        <button
          type="button"
          className={`kairo-icon-btn ${searchOpen ? "active" : ""}`}
          onClick={onToggleSearch}
          title={`${t.search.buttonTitle} (Ctrl+F)`}
        >
          <Search size={15} />
        </button>
        <button type="button" className="kairo-icon-btn" onClick={onFitToScreen} title={t.menu.fitToScreen}>
          <Maximize2 size={15} />
        </button>
        <button
          type="button"
          className={`kairo-icon-btn ${minimapOpen ? "active" : ""}`}
          onClick={onToggleMinimap}
          title={t.menu.minimap}
        >
          <Map size={15} />
        </button>
        <div className="kairo-topbar-sep" />
        <div className="kairo-zoom-group">
          <button type="button" className="kairo-icon-btn" onClick={() => onZoomBy(1 / 1.25)} title={t.menu.zoomOut}>
            <Minus size={15} />
          </button>
          <button type="button" className="kairo-zoom-value" onClick={onResetZoom} title={t.menu.resetZoom}>
            {zoomPercent}%
          </button>
          <button type="button" className="kairo-icon-btn" onClick={() => onZoomBy(1.25)} title={t.menu.zoomIn}>
            <Plus size={15} />
          </button>
        </div>
        <div className="kairo-topbar-sep" />
        <button
          type="button"
          className="kairo-icon-btn"
          onClick={onToggleUiTheme}
          title={`${t.menu.uiTheme}: ${uiTheme === "dark" ? t.menu.themeDark : t.menu.themeLight}`}
        >
          {uiTheme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </button>
        <button
          type="button"
          className="kairo-icon-btn"
          onClick={() => onLanguageChange(language === "pt-BR" ? "en" : "pt-BR")}
          title={`${t.menu.language}: ${language === "pt-BR" ? "PT-BR" : "EN"}`}
        >
          <Globe size={15} />
        </button>
      </div>
    </>
  );
};
