import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types";
import { translations } from "./i18n/translations";
import type {
  DrawPreset,
  GridStyle,
  KairoComment,
  KairoPreferences,
  KairoTool,
  Language,
  ShapeSubtool,
  ToolbarPosition,
} from "./types/kairo";
import {
  buildKairoFile,
  downloadKairoFile,
  exportBoardToPdf,
  exportBoardToPng,
  loadAutosavedBoard,
  loadPreferences,
  readKairoFile,
  saveAutosavedBoard,
  savePreferences,
} from "./utils/storage";
import {
  buildBlockElements,
  createFramePresetElement,
  createStickerElement,
  createStickyNoteElements,
  getViewportCenter,
  type BlockType,
  type TemplateDefinition,
} from "./utils/excalidrawBuilders";
import { TopBar } from "./components/TopBar";
import {
  FloatingToolbar,
  type FramePresetOption,
} from "./components/FloatingToolbar";
import { TemplatesModal } from "./components/TemplatesModal";
import { CommentsLayer } from "./components/CommentsLayer";
import { ElementToolbar } from "./components/ElementToolbar";

function isDarkColor(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

export const App: React.FC = () => {
  const savedBoard = useMemo(() => loadAutosavedBoard(), []);
  const [prefs, setPrefs] = useState<KairoPreferences>(() => {
    const loaded = loadPreferences();
    if (savedBoard) {
      return {
        ...loaded,
        gridStyle: savedBoard.gridStyle || loaded.gridStyle,
        backgroundColor: savedBoard.backgroundColor || loaded.backgroundColor,
      };
    }
    return loaded;
  });

  const t = translations[prefs.language];

  const [boardName, setBoardName] = useState<string>(
    () => savedBoard?.name || translations[prefs.language].untitledBoard
  );
  const [comments, setComments] = useState<KairoComment[]>(
    () => savedBoard?.comments || []
  );

  const [excalidrawAPI, setExcalidrawAPI] =
    useState<ExcalidrawImperativeAPI | null>(null);
  const [activeTool, setActiveTool] = useState<KairoTool>("select");
  const [openSubmenu, setOpenSubmenu] = useState<KairoTool | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);

  const [activeShape, setActiveShape] = useState<ShapeSubtool>("rectangle");
  const [drawPreset, setDrawPreset] = useState<DrawPreset>("pen");
  const [drawColor, setDrawColor] = useState<string>("#0f172a");
  const [drawStrokeWidth, setDrawStrokeWidth] = useState<number>(2);

  const [viewport, setViewport] = useState<{
    scrollX: number;
    scrollY: number;
    zoom: number;
  }>({ scrollX: 0, scrollY: 0, zoom: 1 });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sceneTick, setSceneTick] = useState<number>(0);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  useEffect(() => {
    if (!excalidrawAPI) return;
    if (excalidrawAPI.getAppState().viewBackgroundColor !== "transparent") {
      excalidrawAPI.updateScene({
        appState: { viewBackgroundColor: "transparent" },
      });
    }
  }, [excalidrawAPI]);

  const scheduleAutosave = useCallback(() => {
    if (!excalidrawAPI) return;
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = window.setTimeout(() => {
      const boardFile = buildKairoFile({
        name: boardName,
        gridStyle: prefs.gridStyle,
        backgroundColor: prefs.backgroundColor,
        comments,
        api: excalidrawAPI,
      });
      saveAutosavedBoard(boardFile);
    }, 600);
  }, [excalidrawAPI, boardName, prefs.gridStyle, prefs.backgroundColor, comments]);

  useEffect(() => {
    scheduleAutosave();
  }, [scheduleAutosave]);

  const updatePref = <K extends keyof KairoPreferences>(
    key: K,
    value: KairoPreferences[K]
  ) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  };

  const handleBackgroundColorChange = (color: string) => {
    updatePref("backgroundColor", color);
  };

  const applyDrawPreset = useCallback(
    (preset: DrawPreset, color: string, width: number) => {
      if (!excalidrawAPI) return;
      if (preset === "eraser") {
        excalidrawAPI.setActiveTool({ type: "eraser" });
        return;
      }

      const config: Record<
        Exclude<DrawPreset, "eraser">,
        { opacity: number; strokeWidth: number }
      > = {
        pencil: { opacity: 88, strokeWidth: width },
        pen: { opacity: 100, strokeWidth: Math.max(2, width) },
        crayon: { opacity: 72, strokeWidth: Math.max(4, width) },
        highlighter: { opacity: 35, strokeWidth: Math.max(8, width) },
      };

      const settings = config[preset];
      excalidrawAPI.setActiveTool({ type: "freedraw" });
      excalidrawAPI.updateScene({
        appState: {
          currentItemStrokeColor: color,
          currentItemStrokeWidth: settings.strokeWidth,
          currentItemOpacity: settings.opacity,
        },
      });
    },
    [excalidrawAPI]
  );

  const appendElementsToScene = useCallback(
    (newElements: readonly unknown[], replace = false) => {
      if (!excalidrawAPI) return;
      const existing = replace ? [] : excalidrawAPI.getSceneElements();
      excalidrawAPI.updateScene({
        elements: [...existing, ...newElements] as never,
      });
      excalidrawAPI.setActiveTool({ type: "selection" });
      setActiveTool("select");
    },
    [excalidrawAPI]
  );

  const handleSelectTool = useCallback(
    (tool: KairoTool) => {
      if (tool === "templates") {
        setOpenSubmenu(null);
        setShowTemplates(true);
        return;
      }

      if (
        tool === "insert" ||
        tool === "sticky" ||
        tool === "shapes" ||
        tool === "draw" ||
        tool === "frame" ||
        tool === "stickers"
      ) {
        setOpenSubmenu((prev) => (prev === tool ? null : tool));
        if (tool === "draw") {
          setActiveTool("draw");
          applyDrawPreset(drawPreset, drawColor, drawStrokeWidth);
        } else if (tool === "shapes") {
          setActiveTool("shapes");
          excalidrawAPI?.setActiveTool({ type: activeShape });
        }
        return;
      }

      setOpenSubmenu(null);
      setActiveTool(tool);

      if (!excalidrawAPI) return;
      if (tool === "select") {
        excalidrawAPI.setActiveTool({ type: "selection" });
      } else if (tool === "text") {
        excalidrawAPI.setActiveTool({ type: "text" });
      } else if (tool === "comment") {
        excalidrawAPI.setActiveTool({ type: "selection" });
      }
    },
    [excalidrawAPI, activeShape, drawPreset, drawColor, drawStrokeWidth, applyDrawPreset]
  );

  const handleInsertBlock = (block: BlockType) => {
    if (!excalidrawAPI) return;
    const center = getViewportCenter(excalidrawAPI);
    const elements = buildBlockElements(block, center.x, center.y, prefs.language);
    appendElementsToScene(elements);
    setOpenSubmenu(null);
    showToast(t.status.blockInserted);
  };

  const handleInsertSticky = (color: string) => {
    if (!excalidrawAPI) return;
    const center = getViewportCenter(excalidrawAPI);
    const jitter = (Math.random() - 0.5) * 40;
    const elements = createStickyNoteElements(
      center.x + jitter,
      center.y + jitter,
      color,
      t.sticky.placeholder
    );
    appendElementsToScene(elements);
    setOpenSubmenu(null);
  };

  const handleSelectShape = useCallback(
    (shape: ShapeSubtool) => {
      setActiveShape(shape);
      setActiveTool("shapes");
      setOpenSubmenu(null);
      excalidrawAPI?.setActiveTool({ type: shape });
    },
    [excalidrawAPI]
  );

  const handleSelectDrawPreset = useCallback(
    (preset: DrawPreset) => {
      setDrawPreset(preset);
      setActiveTool("draw");
      applyDrawPreset(preset, drawColor, drawStrokeWidth);
    },
    [applyDrawPreset, drawColor, drawStrokeWidth]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      switch (key) {
        case "v":
          handleSelectTool("select");
          break;
        case "b":
          e.preventDefault();
          handleSelectTool("insert");
          break;
        case "g":
          e.preventDefault();
          handleSelectTool("templates");
          break;
        case "n":
          e.preventDefault();
          handleSelectTool("sticky");
          break;
        case "t":
          handleSelectTool("text");
          break;
        case "s":
          e.preventDefault();
          handleSelectTool("shapes");
          break;
        case "r":
          handleSelectShape("rectangle");
          break;
        case "o":
          handleSelectShape("ellipse");
          break;
        case "d":
          handleSelectShape("diamond");
          break;
        case "a":
          handleSelectShape("arrow");
          break;
        case "l":
          handleSelectShape("line");
          break;
        case "p":
          setOpenSubmenu(null);
          handleSelectDrawPreset(drawPreset === "eraser" ? "pen" : drawPreset);
          break;
        case "e":
          setOpenSubmenu(null);
          handleSelectDrawPreset("eraser");
          break;
        case "f":
          e.preventDefault();
          handleSelectTool("frame");
          break;
        case "k":
          e.preventDefault();
          handleSelectTool("stickers");
          break;
        case "c":
          e.preventDefault();
          handleSelectTool("comment");
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSelectTool, handleSelectShape, handleSelectDrawPreset, drawPreset]);

  const handleChangeDrawColor = (color: string) => {
    setDrawColor(color);
    applyDrawPreset(drawPreset, color, drawStrokeWidth);
  };

  const handleChangeDrawStrokeWidth = (width: number) => {
    setDrawStrokeWidth(width);
    applyDrawPreset(drawPreset, drawColor, width);
  };

  const handleSelectFramePreset = (preset: FramePresetOption) => {
    if (!excalidrawAPI) return;
    setOpenSubmenu(null);
    if (preset.id === "free" || !preset.width || !preset.height) {
      setActiveTool("frame");
      excalidrawAPI.setActiveTool({ type: "frame" });
      return;
    }
    const center = getViewportCenter(excalidrawAPI);
    const labelMap: Record<Exclude<FramePresetOption["id"], "free">, string> = {
      desktop169: "Desktop 16:9",
      slide43: "Slide 4:3",
      mobile: "Mobile",
      a4: "A4",
    };
    const elements = createFramePresetElement(
      center.x,
      center.y,
      preset.width,
      preset.height,
      labelMap[preset.id]
    );
    appendElementsToScene(elements);
  };

  const handleInsertSticker = (emoji: string) => {
    if (!excalidrawAPI) return;
    const center = getViewportCenter(excalidrawAPI);
    const jitter = (Math.random() - 0.5) * 50;
    const elements = createStickerElement(center.x + jitter, center.y + jitter, emoji);
    appendElementsToScene(elements);
    setOpenSubmenu(null);
  };

  const handleSelectTemplate = (template: TemplateDefinition, replaceBoard: boolean) => {
    if (!excalidrawAPI) return;
    const center = getViewportCenter(excalidrawAPI);
    const elements = template.build(center.x, center.y, prefs.language);
    appendElementsToScene(elements, replaceBoard);
    if (replaceBoard) {
      setComments([]);
    }
    setShowTemplates(false);
    showToast(t.status.templateApplied);
  };

  const handleUndo = () => {
    const btn = document.querySelector<HTMLButtonElement>(
      ".kairo-canvas-host .undo-redo-buttons button:first-child"
    );
    if (btn) {
      btn.click();
      return;
    }
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true })
    );
  };

  const handleRedo = () => {
    const btn = document.querySelector<HTMLButtonElement>(
      ".kairo-canvas-host .undo-redo-buttons button:last-child"
    );
    if (btn) {
      btn.click();
      return;
    }
    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "z",
        ctrlKey: true,
        shiftKey: true,
        bubbles: true,
      })
    );
  };

  const handleResetZoom = () => {
    if (!excalidrawAPI) return;
    excalidrawAPI.updateScene({
      appState: { zoom: { value: 1 as never } },
    });
  };

  const handleNewBoard = () => {
    if (!excalidrawAPI) return;
    if (!window.confirm(t.menu.newBoardConfirm)) return;
    excalidrawAPI.resetScene();
    excalidrawAPI.updateScene({
      appState: { viewBackgroundColor: "transparent" },
    });
    setBoardName(t.untitledBoard);
    setComments([]);
  };

  const handleClearBoard = () => {
    if (!excalidrawAPI) return;
    if (!window.confirm(t.menu.clearBoardConfirm)) return;
    excalidrawAPI.updateScene({ elements: [] });
    setComments([]);
  };

  const handleSaveKairo = () => {
    if (!excalidrawAPI) return;
    const boardFile = buildKairoFile({
      name: boardName,
      gridStyle: prefs.gridStyle,
      backgroundColor: prefs.backgroundColor,
      comments,
      api: excalidrawAPI,
    });
    downloadKairoFile(boardFile);
    showToast(t.status.savedKairo);
  };

  const handleImportKairoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !excalidrawAPI) return;
    try {
      const board = await readKairoFile(file);
      setBoardName(board.name);
      updatePref("gridStyle", board.gridStyle);
      updatePref("backgroundColor", board.backgroundColor);
      setComments(board.comments);

      if (board.scene.files && typeof board.scene.files === "object") {
        const filesList = Object.values(board.scene.files);
        if (filesList.length > 0) {
          excalidrawAPI.addFiles(filesList as never);
        }
      }

      excalidrawAPI.updateScene({
        elements: board.scene.elements as never,
        appState: {
          ...(board.scene.appState || {}),
          viewBackgroundColor: "transparent",
        } as never,
      });
      showToast(t.status.loadedKairo);
    } catch {
      showToast(t.status.loadError);
    }
  };

  const handleExportPdf = async () => {
    if (!excalidrawAPI) return;
    await exportBoardToPdf(excalidrawAPI, boardName, prefs.backgroundColor);
    showToast(t.status.exportedPdf);
  };

  const handleExportPng = async () => {
    if (!excalidrawAPI) return;
    await exportBoardToPng(excalidrawAPI, boardName, prefs.backgroundColor);
    showToast(t.status.exportedPng);
  };

  const handleAddComment = (sceneX: number, sceneY: number, text: string) => {
    const newComment: KairoComment = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      x: sceneX,
      y: sceneY,
      text,
      author: t.comments.authorDefault,
      createdAt: new Date().toISOString(),
      resolved: false,
    };
    setComments((prev) => [...prev, newComment]);
  };

  const handleToggleResolveComment = (id: string) => {
    setComments((prev) =>
      prev.map((c) => (c.id === id ? { ...c, resolved: !c.resolved } : c))
    );
  };

  const handleDeleteComment = (id: string) => {
    setComments((prev) => prev.filter((c) => c.id !== id));
  };

  const handleExcalidrawChange = useCallback(
    (_elements: readonly unknown[], appState: AppState, _files: BinaryFiles) => {
      const nextZoom = appState.zoom?.value || 1;
      setViewport((prev) => {
        if (
          Math.abs(prev.scrollX - appState.scrollX) < 0.5 &&
          Math.abs(prev.scrollY - appState.scrollY) < 0.5 &&
          Math.abs(prev.zoom - nextZoom) < 0.001
        ) {
          return prev;
        }
        return {
          scrollX: appState.scrollX,
          scrollY: appState.scrollY,
          zoom: nextZoom,
        };
      });

      const nextSelected = Object.keys(appState.selectedElementIds || {}).filter(
        (id) => appState.selectedElementIds[id]
      );
      setSelectedIds((prev) => {
        if (
          prev.length === nextSelected.length &&
          prev.every((id, i) => id === nextSelected[i])
        ) {
          return prev;
        }
        return nextSelected;
      });
      if (nextSelected.length > 0) {
        setSceneTick((n) => n + 1);
      }

      scheduleAutosave();
    },
    [scheduleAutosave]
  );

  const gridStyleCss = useMemo<React.CSSProperties | null>(() => {
    if (prefs.gridStyle === "none") return null;
    const dark = isDarkColor(prefs.backgroundColor);
    const step = Math.max(10, 28 * viewport.zoom);
    const offsetX = (viewport.scrollX * viewport.zoom) % step;
    const offsetY = (viewport.scrollY * viewport.zoom) % step;

    if (prefs.gridStyle === "lines") {
      const lineColor = dark ? "rgba(255, 255, 255, 0.1)" : "rgba(15, 23, 42, 0.08)";
      return {
        backgroundImage: `linear-gradient(to right, ${lineColor} 1px, transparent 1px), linear-gradient(to bottom, ${lineColor} 1px, transparent 1px)`,
        backgroundSize: `${step}px ${step}px`,
        backgroundPosition: `${offsetX}px ${offsetY}px`,
      };
    }

    const dotColor = dark ? "rgba(255, 255, 255, 0.22)" : "rgba(15, 23, 42, 0.18)";
    return {
      backgroundImage: `radial-gradient(circle, ${dotColor} 1.35px, transparent 1.35px)`,
      backgroundSize: `${step}px ${step}px`,
      backgroundPosition: `${offsetX}px ${offsetY}px`,
    };
  }, [prefs.gridStyle, prefs.backgroundColor, viewport]);

  const initialData = useMemo(() => {
    if (savedBoard?.scene) {
      return {
        elements: savedBoard.scene.elements as never,
        appState: {
          ...(savedBoard.scene.appState || {}),
          viewBackgroundColor: "transparent",
        },
        files: (savedBoard.scene.files || {}) as never,
      };
    }
    return {
      elements: [],
      appState: {
        viewBackgroundColor: "transparent",
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="kairo-app">
      <div
        className="kairo-bg-layer"
        style={{
          backgroundColor: prefs.backgroundColor,
          ...(gridStyleCss || {}),
        }}
      />

      <div className="kairo-canvas-host">
        <Excalidraw
          excalidrawAPI={(api) => setExcalidrawAPI(api)}
          initialData={initialData}
          langCode={prefs.language === "pt-BR" ? "pt-BR" : "en"}
          onChange={handleExcalidrawChange}
          UIOptions={{
            canvasActions: {
              changeViewBackgroundColor: false,
              clearCanvas: false,
              loadScene: false,
              saveToActiveFile: false,
              toggleTheme: false,
              export: false,
              saveAsImage: false,
            },
          }}
        />
      </div>

      <ElementToolbar
        t={t}
        api={excalidrawAPI}
        selectedIds={selectedIds}
        toolbarAtTop={prefs.toolbarPosition === "top"}
        sceneTick={sceneTick}
      />

      <TopBar
        t={t}
        boardName={boardName}
        onBoardNameChange={setBoardName}
        language={prefs.language}
        onLanguageChange={(lang: Language) => updatePref("language", lang)}
        gridStyle={prefs.gridStyle}
        onGridStyleChange={(style: GridStyle) => updatePref("gridStyle", style)}
        backgroundColor={prefs.backgroundColor}
        onBackgroundColorChange={handleBackgroundColorChange}
        toolbarPosition={prefs.toolbarPosition}
        onToolbarPositionChange={(pos: ToolbarPosition) =>
          updatePref("toolbarPosition", pos)
        }
        showToolDescriptions={prefs.showToolDescriptions}
        onToggleDescriptions={() =>
          updatePref("showToolDescriptions", !prefs.showToolDescriptions)
        }
        zoomPercent={Math.round(viewport.zoom * 100)}
        onResetZoom={handleResetZoom}
        onNewBoard={handleNewBoard}
        onClearBoard={handleClearBoard}
        onImportKairo={() => fileInputRef.current?.click()}
        onSaveKairo={handleSaveKairo}
        onExportPdf={handleExportPdf}
        onExportPng={handleExportPng}
      />

      <FloatingToolbar
        t={t}
        position={prefs.toolbarPosition}
        activeTool={activeTool}
        openSubmenu={openSubmenu}
        showToolDescriptions={prefs.showToolDescriptions}
        activeShape={activeShape}
        drawPreset={drawPreset}
        drawColor={drawColor}
        drawStrokeWidth={drawStrokeWidth}
        onSelectTool={handleSelectTool}
        onCloseSubmenu={() => setOpenSubmenu(null)}
        onInsertBlock={handleInsertBlock}
        onInsertSticky={handleInsertSticky}
        onSelectShape={handleSelectShape}
        onSelectDrawPreset={handleSelectDrawPreset}
        onChangeDrawColor={handleChangeDrawColor}
        onChangeDrawStrokeWidth={handleChangeDrawStrokeWidth}
        onSelectFramePreset={handleSelectFramePreset}
        onInsertSticker={handleInsertSticker}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />

      <CommentsLayer
        t={t}
        comments={comments}
        activeCommentMode={activeTool === "comment"}
        viewport={viewport}
        onAddComment={handleAddComment}
        onToggleResolve={handleToggleResolveComment}
        onDeleteComment={handleDeleteComment}
        onCancelCommentMode={() => setActiveTool("select")}
      />

      {showTemplates && (
        <TemplatesModal
          t={t}
          language={prefs.language}
          onClose={() => setShowTemplates(false)}
          onSelectTemplate={handleSelectTemplate}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".kairo,application/json"
        style={{ display: "none" }}
        onChange={handleImportKairoFile}
      />

      {toast && <div className="kairo-toast">{toast}</div>}
    </div>
  );
};

export default App;
