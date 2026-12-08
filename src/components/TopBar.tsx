import React, { useState, useRef, useEffect } from "react";
import {
  MoreVertical,
  Upload,
  FilePlus,
  FolderOpen,
  Save,
  FileText,
  Image as ImageIcon,
  Trash2,
  Globe,
  Grid3X3,
  Palette,
  PanelLeft,
  Info,
} from "lucide-react";
import type {
  GridStyle,
  Language,
  ToolbarPosition,
} from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";

interface TopBarProps {
  t: TranslationDictionary;
  boardName: string;
  onBoardNameChange: (name: string) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  gridStyle: GridStyle;
  onGridStyleChange: (style: GridStyle) => void;
  backgroundColor: string;
  onBackgroundColorChange: (color: string) => void;
  toolbarPosition: ToolbarPosition;
  onToolbarPositionChange: (pos: ToolbarPosition) => void;
  showToolDescriptions: boolean;
  onToggleDescriptions: () => void;
  zoomPercent: number;
  onResetZoom: () => void;
  onNewBoard: () => void;
  onClearBoard: () => void;
  onImportKairo: () => void;
  onSaveKairo: () => void;
  onExportPdf: () => void;
  onExportPng: () => void;
}

const BG_SWATCHES = [
  "#f8fafc",
  "#ffffff",
  "#fefce8",
  "#f0fdf4",
  "#eff6ff",
  "#fdf2f8",
  "#1e293b",
  "#0f172a",
];

export const TopBar: React.FC<TopBarProps> = ({
  t,
  boardName,
  onBoardNameChange,
  language,
  onLanguageChange,
  gridStyle,
  onGridStyleChange,
  backgroundColor,
  onBackgroundColorChange,
  toolbarPosition,
  onToolbarPositionChange,
  showToolDescriptions,
  onToggleDescriptions,
  zoomPercent,
  onResetZoom,
  onNewBoard,
  onClearBoard,
  onImportKairo,
  onSaveKairo,
  onExportPdf,
  onExportPng,
}) => {
  const [openMenu, setOpenMenu] = useState<"main" | "export" | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <>
      <div className="kairo-topbar-left" ref={wrapperRef}>
        <div className="kairo-logo-badge" title={`Kairo — ${t.appTagline}`}>
          K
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
            className={`kairo-icon-btn ${openMenu === "main" ? "active" : ""}`}
            onClick={() => setOpenMenu(openMenu === "main" ? null : "main")}
            title={t.menu.board}
          >
            <MoreVertical size={18} />
          </button>

          {openMenu === "main" && (
            <div className="kairo-dropdown">
              <div className="kairo-dropdown-section">{t.menu.board}</div>
              <button
                className="kairo-dropdown-item"
                onClick={() => {
                  setOpenMenu(null);
                  onNewBoard();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <FilePlus size={15} /> {t.menu.newBoard}
                </span>
              </button>
              <button
                className="kairo-dropdown-item"
                onClick={() => {
                  setOpenMenu(null);
                  onImportKairo();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <FolderOpen size={15} /> {t.menu.openFile}
                </span>
              </button>

              <div className="kairo-divider" />

              <div className="kairo-dropdown-section">
                <Palette size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                {t.menu.backgroundColor}
              </div>
              <div className="kairo-swatch-row">
                {BG_SWATCHES.map((color) => (
                  <button
                    key={color}
                    className={`kairo-swatch ${backgroundColor === color ? "selected" : ""}`}
                    style={{ background: color }}
                    onClick={() => onBackgroundColorChange(color)}
                    title={color}
                  />
                ))}
                <input
                  type="color"
                  value={backgroundColor}
                  onChange={(e) => onBackgroundColorChange(e.target.value)}
                  style={{
                    width: 24,
                    height: 24,
                    border: "none",
                    padding: 0,
                    background: "transparent",
                    cursor: "pointer",
                  }}
                  title={t.menu.backgroundColor}
                />
              </div>

              <div className="kairo-dropdown-section">
                <Grid3X3 size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                {t.menu.gridStyle}
              </div>
              <div className="kairo-segmented">
                {(["none", "lines", "dots"] as GridStyle[]).map((style) => (
                  <button
                    key={style}
                    className={`kairo-seg-btn ${gridStyle === style ? "active" : ""}`}
                    onClick={() => onGridStyleChange(style)}
                  >
                    {style === "none"
                      ? t.menu.gridNone
                      : style === "lines"
                      ? t.menu.gridLines
                      : t.menu.gridDots}
                  </button>
                ))}
              </div>

              <div className="kairo-dropdown-section">
                <PanelLeft size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                {t.menu.toolbarPosition}
              </div>
              <div className="kairo-segmented cols-4">
                {(["left", "right", "top", "bottom"] as ToolbarPosition[]).map((pos) => (
                  <button
                    key={pos}
                    className={`kairo-seg-btn ${toolbarPosition === pos ? "active" : ""}`}
                    onClick={() => onToolbarPositionChange(pos)}
                  >
                    {pos === "left"
                      ? t.menu.posLeft
                      : pos === "right"
                      ? t.menu.posRight
                      : pos === "top"
                      ? t.menu.posTop
                      : t.menu.posBottom}
                  </button>
                ))}
              </div>

              <div className="kairo-divider" />

              <button className="kairo-dropdown-item" onClick={onToggleDescriptions}>
                <span className="kairo-dropdown-item-left">
                  <Info size={15} /> {t.menu.showDescriptions}
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#4f46e5" }}>
                  {showToolDescriptions ? "ON" : "OFF"}
                </span>
              </button>

              <button
                className="kairo-dropdown-item danger"
                onClick={() => {
                  setOpenMenu(null);
                  onClearBoard();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <Trash2 size={15} /> {t.menu.clearBoard}
                </span>
              </button>
            </div>
          )}
        </div>

        <div style={{ position: "relative" }}>
          <button
            className={`kairo-icon-btn ${openMenu === "export" ? "active" : ""}`}
            onClick={() => setOpenMenu(openMenu === "export" ? null : "export")}
            title={t.menu.saveKairo}
          >
            <Upload size={17} />
          </button>

          {openMenu === "export" && (
            <div className="kairo-dropdown" style={{ minWidth: 220 }}>
              <button
                className="kairo-dropdown-item"
                onClick={() => {
                  setOpenMenu(null);
                  onSaveKairo();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <Save size={15} /> {t.menu.saveKairo}
                </span>
              </button>
              <button
                className="kairo-dropdown-item"
                onClick={() => {
                  setOpenMenu(null);
                  onExportPdf();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <FileText size={15} /> {t.menu.exportPdf}
                </span>
              </button>
              <button
                className="kairo-dropdown-item"
                onClick={() => {
                  setOpenMenu(null);
                  onExportPng();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <ImageIcon size={15} /> {t.menu.exportPng}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="kairo-topbar-right">
        <span style={{ fontSize: 11 }}>{t.savedLocally}</span>
        <button
          className="kairo-pill-btn"
          onClick={onResetZoom}
          title={t.menu.resetZoom}
        >
          {zoomPercent}%
        </button>
        <button
          className="kairo-pill-btn"
          onClick={() => onLanguageChange(language === "pt-BR" ? "en" : "pt-BR")}
          title={t.menu.language}
        >
          <Globe size={13} />
          {language === "pt-BR" ? "PT-BR" : "EN"}
        </button>
      </div>
    </>
  );
};
