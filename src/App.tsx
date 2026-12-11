import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CaptureUpdateAction, convertToExcalidrawElements, Excalidraw, FONT_FAMILY } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import type {
  AppState,
  BinaryFiles,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types";
import { translations } from "./i18n/translations";
import { StickerHold } from "./components/StickerHold";
import { Minimap } from "./components/Minimap";
import { reconcileArrowAnchors, type AEl } from "./utils/arrowAnchors";
import { syncHistorySnapshot } from "./utils/historySync";
import { stickerDataUrl } from "./data/stickers";
import type { Sticker } from "./data/stickers";
import type {
  DrawPreset,
  DrawSlot,
  DrawSlotKind,
  GridStyle,
  KairoBoardRecord,
  KairoComment,
  KairoCustomTemplate,
  KairoHistoryEntry,
  KairoPreferences,
  KairoRichText,
  KairoTool,
  Language,
  ShapeSubtool,
  ToolbarPosition,
} from "./types/kairo";
import {
  buildKairoFile,
  createBoardRecord,
  deleteCustomTemplateAsync,
  downloadKairoFile,
  exportBoardToPdf,
  exportBoardToPng,
  getActiveBoardId,
  loadAllBoards,
  loadAllBoardsAsync,
  loadBoardHistory,
  loadBoardHistoryAsync,
  loadCustomTemplatesAsync,
  loadPreferences,
  pushBoardHistory,
  readKairoFile,
  saveAllBoards,
  saveAutosavedBoard,
  saveCustomTemplateAsync,
  savePreferences,
  setActiveBoardId,
} from "./utils/storage";
import {
  buildBlockElements,
  createFramePresetElement,
  createStickerImageElement,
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
import { createStickyElements } from "./components/notes/noteModel";
import { createPadElements } from "./components/notes/padArt";
import { fitStickyNotes } from "./components/notes/noteFit";
import { NoteBadges } from "./components/notes/NoteBadges";
import { usePadDrag } from "./components/notes/usePadDrag";
import { BoardsDrawer } from "./components/BoardsDrawer";
import { HistoryDrawer } from "./components/HistoryDrawer";
import { QuickConnectors } from "./components/QuickConnectors";
import { DrawOverlay } from "./components/DrawOverlay";
import { ImageCropOverlay } from "./components/ImageCropOverlay";
import { RichTextLayer } from "./components/RichTextLayer";
import { recognizeSmartShape, type RawFreedrawElement } from "./utils/drawTools";

import { EXCALIDRAW_UI_OPTIONS, isDarkColor } from "./utils/appHelpers";
import { buildGridStyle } from "./utils/gridStyle";
import { useListAutoContinue } from "./hooks/useListAutoContinue";

const isNoteOrNoteText = (
  el: { customData?: { kairoNote?: string }; containerId?: string | null },
  all: readonly { id: string; customData?: { kairoNote?: string } }[]
) => Boolean(el.customData?.kairoNote || (el.containerId && all.find((e) => e.id === el.containerId)?.customData?.kairoNote));

export const App: React.FC = () => {
  const initialPrefs = useMemo(() => loadPreferences(), []);
  const initialBoardsState = useMemo(() => {
    const all = loadAllBoards(translations[initialPrefs.language].untitledBoard);
    const savedActive = getActiveBoardId();
    const active = all.find((b) => b.id === savedActive) || all[0];
    return { all, active };
  }, [initialPrefs.language]);

  const [boards, setBoards] = useState<KairoBoardRecord[]>(initialBoardsState.all);
  const boardsRef = useRef<KairoBoardRecord[]>(boards);
  boardsRef.current = boards;
  const [activeBoardId, setActiveBoardIdState] = useState<string>(
    initialBoardsState.active.id
  );
  const [showBoardsDrawer, setShowBoardsDrawer] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [croppingImageId, setCroppingImageId] = useState<string | null>(null);
  const [historyEntries, setHistoryEntries] = useState<KairoHistoryEntry[]>(() =>
    loadBoardHistory(initialBoardsState.active.id)
  );
  const [customTemplates, setCustomTemplates] = useState<KairoCustomTemplate[]>([]);
  const lastHistoryAtRef = useRef<number>(Date.now());
  const idbHydratedRef = useRef<boolean>(false);

  const [prefs, setPrefs] = useState<KairoPreferences>(() => ({
    ...initialPrefs,
    gridStyle: initialBoardsState.active.gridStyle || initialPrefs.gridStyle,
    backgroundColor:
      initialBoardsState.active.backgroundColor || initialPrefs.backgroundColor,
  }));

  const t = translations[prefs.language];

  const [boardName, setBoardName] = useState<string>(
    () => initialBoardsState.active.name || translations[prefs.language].untitledBoard
  );
  const [comments, setComments] = useState<KairoComment[]>(
    () => initialBoardsState.active.comments || []
  );
  const [richTexts, setRichTexts] = useState<KairoRichText[]>(
    () => initialBoardsState.active.richTexts || []
  );
  const [selectedRichTextId, setSelectedRichTextId] = useState<string | null>(null);

  const [excalidrawAPI, setExcalidrawAPI] =
    useState<ExcalidrawImperativeAPI | null>(null);
  const handleExcalidrawAPI = useCallback((api: ExcalidrawImperativeAPI) => {
    setExcalidrawAPI(api);  }, []);
  const pointerSceneRef = useRef<[number, number] | null>(null);
  useEffect(() => {
    if (!excalidrawAPI) return;
    const onMove = (e: PointerEvent) => {
      const st = excalidrawAPI.getAppState();
      pointerSceneRef.current = [
        (e.clientX - st.offsetLeft) / st.zoom.value - st.scrollX,
        (e.clientY - st.offsetTop) / st.zoom.value - st.scrollY,
      ];
    };
    window.addEventListener("pointermove", onMove, true);
    return () => window.removeEventListener("pointermove", onMove, true);
  }, [excalidrawAPI]);
  const lastSelectedSigRef = useRef<string>("");
  const lastElementsSigRef = useRef<string>("");
  const prevImagesRef = useRef<
    Map<string, { x: number; y: number; width: number; height: number }>
  >(new Map());
  const prevBoundArrowsRef = useRef<
    Map<
      string,
      {
        x: number;
        y: number;
        pointsKey: string;
        startBinding: unknown;
        endBinding: unknown;
      }
    >
  >(new Map());
  const isEditingArrowViaHandleRef = useRef<boolean>(false);
  const isSyncingAttachedRef = useRef<boolean>(false);
  const [activeTool, setActiveTool] = useState<KairoTool>("select");
  const [openSubmenu, setOpenSubmenu] = useState<KairoTool | null>(null);
  const [heldSticker, setHeldSticker] = useState<{
    sticker: Sticker;
    origin: { x: number; y: number; size: number };
  } | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);

  const [activeShape, setActiveShape] = useState<ShapeSubtool>("rectangle");
  const [drawPreset, setDrawPreset] = useState<DrawPreset>("pen");
  const [activeSlotIndex, setActiveSlotIndex] = useState<
    Record<DrawSlotKind, 0 | 1 | 2>
  >({ pen: 0, highlighter: 0, smart: 0, eraser: 1 });
  const activeToolRef = useRef<KairoTool>(activeTool);
  activeToolRef.current = activeTool;
  const drawPresetRef = useRef<DrawPreset>(drawPreset);
  drawPresetRef.current = drawPreset;
  const lastExcalidrawToolRef = useRef<string>("selection");
  const pendingSmartIdRef = useRef<string | null>(null);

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

  // Hydrate full boards (including large embedded images), history, and custom templates from IndexedDB
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [idbBoards, idbTemplates] = await Promise.all([
        loadAllBoardsAsync(translations[initialPrefs.language].untitledBoard),
        loadCustomTemplatesAsync(),
      ]);
      if (cancelled) return;
      setCustomTemplates(idbTemplates);
      if (idbBoards.length > 0 && !idbHydratedRef.current) {
        idbHydratedRef.current = true;
        boardsRef.current = idbBoards;
        setBoards(idbBoards);
        const savedId = getActiveBoardId();
        const active = idbBoards.find((b) => b.id === savedId) || idbBoards[0];
        if (active) {
          const hist = await loadBoardHistoryAsync(active.id);
          if (!cancelled) setHistoryEntries(hist);
          if (excalidrawAPI && active.scene) {
            if (active.scene.files && typeof active.scene.files === "object") {
              const filesList = Object.values(active.scene.files);
              if (filesList.length > 0) {
                excalidrawAPI.addFiles(filesList as never);
              }
            }
            const curEls = excalidrawAPI.getSceneElements();
            const idbEls = active.scene.elements || [];
            if (idbEls.length > curEls.length) {
              excalidrawAPI.updateScene({
                elements: idbEls as never,
                appState: {
                  ...(active.scene.appState || {}),
                  viewBackgroundColor: "transparent",
                } as never,
              });
            }
            setRichTexts(active.richTexts || []);
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [excalidrawAPI, initialPrefs.language]);

  useEffect(() => {
    if (!excalidrawAPI) return;
    if (excalidrawAPI.getAppState().viewBackgroundColor !== "transparent") {
      excalidrawAPI.updateScene({
        appState: { viewBackgroundColor: "transparent" },
      });
    }
  }, [excalidrawAPI]);

  const snapshotCurrentBoard = useCallback((): KairoBoardRecord[] => {
    if (!excalidrawAPI) return boardsRef.current;
    const boardFile = buildKairoFile({
      name: boardName,
      gridStyle: prefs.gridStyle,
      backgroundColor: prefs.backgroundColor,
      comments,
      richTexts,
      api: excalidrawAPI,
    });
    saveAutosavedBoard(boardFile);
    const updatedList = boardsRef.current.map((b) =>
      b.id === activeBoardId
        ? {
            ...b,
            ...boardFile,
            id: b.id,
            favorite: b.favorite,
          }
        : b
    );
    boardsRef.current = updatedList;
    saveAllBoards(updatedList);
    setBoards(updatedList);

    // Periodically record an auto-history snapshot (at most once every 25s when board changes)
    const now = Date.now();
    if (now - lastHistoryAtRef.current > 25000) {
      lastHistoryAtRef.current = now;
      const nonDeleted = (boardFile.scene.elements || []).filter(
        (el) => !(el as { isDeleted?: boolean })?.isDeleted
      ).length;
      const entry: KairoHistoryEntry = {
        id: `hist-${now}-${Math.random().toString(36).slice(2, 6)}`,
        boardId: activeBoardId,
        label: translations[prefs.language].historyDrawer.autoSnapshot,
        createdAt: new Date(now).toISOString(),
        elementCount: nonDeleted,
        backgroundColor: prefs.backgroundColor,
        gridStyle: prefs.gridStyle,
        comments,
        scene: boardFile.scene,
      };
      setHistoryEntries(pushBoardHistory(entry));
    }

    return updatedList;
  }, [
    excalidrawAPI,
    activeBoardId,
    boardName,
    prefs.language,
    prefs.gridStyle,
    prefs.backgroundColor,
    comments,
    richTexts,
  ]);

  const scheduleAutosave = useCallback(() => {
    if (!excalidrawAPI) return;
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = window.setTimeout(() => {
      snapshotCurrentBoard();
    }, 600);
  }, [excalidrawAPI, snapshotCurrentBoard]);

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
    (
      preset: DrawPreset,
      slots = prefs.drawSlots,
      slotIndices = activeSlotIndex
    ) => {
      if (!excalidrawAPI) return;
      if (preset === "eraser") {
        excalidrawAPI.setActiveTool({ type: "eraser" });
        return;
      }
      if (preset === "precisionEraser" || preset === "strokeEraser" || preset === "lasso") {
        excalidrawAPI.setActiveTool({ type: "selection" });
        return;
      }

      const slot = slots[preset][slotIndices[preset]];
      excalidrawAPI.setActiveTool({ type: "freedraw" });
      excalidrawAPI.updateScene({
        appState: {
          currentItemStrokeColor: slot.color,
          currentItemStrokeWidth: slot.width,
          currentItemOpacity: preset === "highlighter" ? 38 : 100,
        },
      });
    },
    [excalidrawAPI, prefs.drawSlots, activeSlotIndex]
  );

  const appendElementsToScene = useCallback(
    (newElements: readonly unknown[], replace = false) => {
      if (!excalidrawAPI) return;
      const existing = replace ? [] : excalidrawAPI.getSceneElements();
      excalidrawAPI.updateScene({
        elements: [...existing, ...newElements] as never,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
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

      if (tool === "draw") {
        setOpenSubmenu(null);
        setActiveTool("draw");
        applyDrawPreset(drawPreset);
        return;
      }

      if (
        tool === "insert" ||
        tool === "sticky" ||
        tool === "shapes" ||
        tool === "frame" ||
        tool === "stickers"
      ) {
        setOpenSubmenu((prev) => (prev === tool ? null : tool));
        if (tool === "shapes") {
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
      } else if (tool === "hand") {
        excalidrawAPI.setActiveTool({ type: "hand" });
      } else if (tool === "text") {
        excalidrawAPI.setActiveTool({ type: "selection" });
      } else if (tool === "comment") {
        excalidrawAPI.setActiveTool({ type: "selection" });
      }
    },
    [excalidrawAPI, activeShape, drawPreset, applyDrawPreset]
  );

  const handlePlaceTextClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;
      const sceneX = clientX / viewport.zoom - viewport.scrollX;
      const sceneY = clientY / viewport.zoom - viewport.scrollY;
      const dark = isDarkColor(prefs.backgroundColor);

      const newId = `rt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const created: KairoRichText = {
        id: newId,
        x: sceneX - 10,
        y: sceneY - 18,
        width: 220,
        html: t.tools.text.name,
        fontFamily: "Inter",
        fontSize: 22,
        lineHeight: 1.25,
        textAlign: "left",
        color: dark ? "#f8fafc" : "#0f172a",
        backgroundColor: "transparent",
        borderColor: "transparent",
        borderWidth: 2,
        opacity: 100,
      };
      setRichTexts((prev) => [...prev, created]);
      setSelectedRichTextId(newId);
      if (excalidrawAPI) {
        excalidrawAPI.setActiveTool({ type: "selection" });
        excalidrawAPI.updateScene({ appState: { selectedElementIds: {} } });
      }
      setActiveTool("select");
    },
    [excalidrawAPI, viewport, prefs.backgroundColor, t.tools.text.name]
  );

  const handleUpdateRichText = useCallback(
    (id: string, patch: Partial<KairoRichText>) => {
      setRichTexts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    []
  );

  const handleDuplicateRichText = useCallback((id: string) => {
    setRichTexts((prev) => {
      const src = prev.find((item) => item.id === id);
      if (!src) return prev;
      const newId = `rt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setSelectedRichTextId(newId);
      return [...prev, { ...src, id: newId, x: src.x + 28, y: src.y + 28 }];
    });
  }, []);

  const handleDeleteRichText = useCallback((id: string) => {
    setRichTexts((prev) => prev.filter((item) => item.id !== id));
    setSelectedRichTextId((prev) => (prev === id ? null : prev));
  }, []);

  const handleInsertBlock = (block: BlockType) => {
    if (!excalidrawAPI) return;
    const center = getViewportCenter(excalidrawAPI);
    const elements = buildBlockElements(block, center.x, center.y, prefs.language);
    // One outermost group so the whole block selects, moves and resizes as a unit.
    const blockGroupId = `block-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const grouped = elements.map((el) => ({
      ...el,
      groupIds: [...(el.groupIds ?? []), blockGroupId],
    }));
    appendElementsToScene(grouped);
    setOpenSubmenu(null);
    showToast(t.status.blockInserted);
  };

  const handleInsertSticky = (color: string) => {
    if (!excalidrawAPI) return;
    const center = getViewportCenter(excalidrawAPI);
    const jitter = (Math.random() - 0.5) * 40;
    appendElementsToScene(
      createStickyElements(center.x + jitter, center.y + jitter, color, "M", t.sticky.placeholder)
    );
    setOpenSubmenu(null);
  };

  const handleInsertStickyPad = (color: string) => {
    if (!excalidrawAPI) return;
    const center = getViewportCenter(excalidrawAPI);
    appendElementsToScene(createPadElements(excalidrawAPI, center.x, center.y, color, "M", t.sticky.padTitle));
    setOpenSubmenu(null);
    showToast(t.sticky.padHint);
  };

  usePadDrag(excalidrawAPI, t.sticky.placeholder);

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
      applyDrawPreset(preset);
    },
    [applyDrawPreset]
  );

  const handleSelectDrawSlot = useCallback(
    (kind: DrawSlotKind, index: 0 | 1 | 2) => {
      const nextIndices = { ...activeSlotIndex, [kind]: index };
      setActiveSlotIndex(nextIndices);
      setActiveTool("draw");
      if (kind === "eraser") return; // the pen erasers read the slot directly
      setDrawPreset(kind);
      applyDrawPreset(kind, prefs.drawSlots, nextIndices);
    },
    [activeSlotIndex, prefs.drawSlots, applyDrawPreset]
  );

  const handleUpdateDrawSlot = useCallback(
    (
      kind: DrawSlotKind,
      index: 0 | 1 | 2,
      patch: Partial<DrawSlot>
    ) => {
      const nextGroup = [...prefs.drawSlots[kind]] as [DrawSlot, DrawSlot, DrawSlot];
      nextGroup[index] = { ...nextGroup[index], ...patch };
      const nextSlots = { ...prefs.drawSlots, [kind]: nextGroup };
      updatePref("drawSlots", nextSlots);
      if (kind !== "eraser") applyDrawPreset(kind, nextSlots, activeSlotIndex);
    },
    [prefs.drawSlots, activeSlotIndex, applyDrawPreset]
  );

  const handleLassoComplete = useCallback(
    (ids: string[], additive = false) => {
      if (!excalidrawAPI) return;
      if (ids.length === 0) {
        if (!additive) {
          excalidrawAPI.updateScene({
            appState: { selectedElementIds: {}, selectedGroupIds: {} },
          });
        }
        return;
      }
      const prevSelected = additive
        ? excalidrawAPI.getAppState().selectedElementIds || {}
        : {};
      const selectedMap: Record<string, true> = {};
      Object.keys(prevSelected).forEach((id) => {
        if (prevSelected[id]) selectedMap[id] = true;
      });
      ids.forEach((id) => {
        selectedMap[id] = true;
      });
      excalidrawAPI.setActiveTool({ type: "selection" });
      excalidrawAPI.updateScene({
        appState: {
          selectedElementIds: selectedMap,
          selectedGroupIds: {},
        },
      });
      setActiveTool("select");
    },
    [excalidrawAPI]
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
      if (excalidrawAPI?.getAppState().editingTextElement) {
        return;
      }

      const key = e.key.toLowerCase();
      if (e.shiftKey && e.code === "Digit1") {
        e.preventDefault();
        e.stopPropagation();
        if (excalidrawAPI) {
          const els = excalidrawAPI.getSceneElements();
          if (els.length > 0) {
            excalidrawAPI.scrollToContent(undefined, { fitToContent: true, animate: true });
          } else {
            excalidrawAPI.updateScene({ appState: { zoom: { value: 1 as never } } });
          }
        }
        return;
      }
      const intercept = () => {
        e.preventDefault();
        e.stopPropagation();
      };
      switch (key) {
        case "v":
          intercept();
          handleSelectTool("select");
          break;
        case "h":
          intercept();
          handleSelectTool("hand");
          break;
        case "b":
          intercept();
          handleSelectTool("insert");
          break;
        case "g":
          intercept();
          handleSelectTool("templates");
          break;
        case "n":
          intercept();
          handleSelectTool("sticky");
          break;
        case "t":
          intercept();
          handleSelectTool("text");
          break;
        case "s":
          intercept();
          handleSelectTool("shapes");
          break;
        case "r":
          intercept();
          handleSelectShape("rectangle");
          break;
        case "o":
          intercept();
          handleSelectShape("ellipse");
          break;
        case "d":
          intercept();
          handleSelectShape("diamond");
          break;
        case "a":
          intercept();
          handleSelectShape("arrow");
          break;
        case "l":
          intercept();
          handleSelectShape("line");
          break;
        case "p":
          intercept();
          setOpenSubmenu(null);
          handleSelectDrawPreset(
            drawPreset === "eraser" ||
              drawPreset === "precisionEraser" ||
              drawPreset === "strokeEraser" ||
              drawPreset === "lasso"
              ? "pen"
              : drawPreset
          );
          break;
        case "e":
          intercept();
          setOpenSubmenu(null);
          handleSelectDrawPreset("eraser");
          break;
        case "f":
          intercept();
          handleSelectTool("frame");
          break;
        case "k":
          intercept();
          handleSelectTool("stickers");
          break;
        case "c":
          intercept();
          handleSelectTool("comment");
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [excalidrawAPI, handleSelectTool, handleSelectShape, handleSelectDrawPreset, drawPreset]);

  useListAutoContinue();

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

  // Picking a sticker "peels" it: it follows the cursor until the board is clicked.
  const handleInsertSticker = (sticker: Sticker, origin: { x: number; y: number; size: number }) => {
    if (!excalidrawAPI) return;
    setHeldSticker({ sticker, origin }); // panel stays open to pick more
    {
      // Warm Excalidraw's image cache with a throwaway off-screen element, so the real one doesn't
      // flash its white "loading image" placeholder when placed. NEVER keeps it out of undo history.
      const lang = prefs.language === "pt-BR" ? "pt" : "en";
      const fileId = `${sticker.id}-${lang}`;
      excalidrawAPI.addFiles([
        { id: fileId, mimeType: sticker.emoji ? "image/png" : "image/svg+xml", dataURL: stickerDataUrl(sticker, lang), created: Date.now() },
      ] as never);
      const [tmp] = createStickerImageElement(-5e4, -5e4, 10, fileId);
      excalidrawAPI.updateScene({
        elements: [...excalidrawAPI.getSceneElementsIncludingDeleted(), tmp] as never,
        captureUpdate: CaptureUpdateAction.NEVER,
      });
      window.setTimeout(() => {
        excalidrawAPI.updateScene({
          elements: excalidrawAPI.getSceneElementsIncludingDeleted().map((e) =>
            e.id === tmp.id
              ? { ...e, isDeleted: true, version: e.version + 1, versionNonce: (Math.random() * 1e9) | 0 }
              : e
          ) as never,
          captureUpdate: CaptureUpdateAction.NEVER,
        });
      }, 400);
    }
  };

  const handlePlaceSticker = async (clientX: number, clientY: number) => {
    if (!excalidrawAPI || !heldSticker) return;
    const { sticker, origin } = heldSticker;
    const st = excalidrawAPI.getAppState();
    const x = (clientX - st.offsetLeft) / st.zoom.value - st.scrollX;
    const y = (clientY - st.offsetTop) / st.zoom.value - st.scrollY;
    const lang = prefs.language === "pt-BR" ? "pt" : "en";
    const fileId = `${sticker.id}-${lang}`;
    excalidrawAPI.addFiles([
      { id: fileId, mimeType: sticker.emoji ? "image/png" : "image/svg+xml", dataURL: stickerDataUrl(sticker, lang), created: Date.now() },
    ] as never);
    appendElementsToScene(createStickerImageElement(x, y, origin.size / st.zoom.value, fileId));
    // Commit to Excalidraw's history snapshot so later moves/resizes of the sticker are undoable too.
    await syncHistorySnapshot(excalidrawAPI);
  };

  const handleSelectTemplate = (template: TemplateDefinition, replaceBoard: boolean) => {
    if (!excalidrawAPI) return;
    const center = getViewportCenter(excalidrawAPI);
    const elements = template.build(center.x, center.y, prefs.language);
    appendElementsToScene(elements, replaceBoard);
    if (replaceBoard) {
      setComments([]);
      setRichTexts([]);
    }
    setShowTemplates(false);
    showToast(t.status.templateApplied);
  };

  const handleSaveCurrentAsTemplate = async () => {
    if (!excalidrawAPI) return;
    const nameInput = window.prompt(
      t.templatesModal.templateNamePrompt,
      boardName || t.untitledBoard
    );
    if (!nameInput || !nameInput.trim()) return;
    const boardFile = buildKairoFile({
      name: nameInput.trim(),
      gridStyle: prefs.gridStyle,
      backgroundColor: prefs.backgroundColor,
      comments: [],
      richTexts,
      api: excalidrawAPI,
    });
    const nonDeletedCount =
      (boardFile.scene.elements || []).filter(
        (el) => !(el as { isDeleted?: boolean })?.isDeleted
      ).length + richTexts.length;

    const newTemplate: KairoCustomTemplate = {
      id: `tpl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: nameInput.trim(),
      description: "",
      createdAt: new Date().toISOString(),
      backgroundColor: prefs.backgroundColor,
      gridStyle: prefs.gridStyle,
      elementCount: nonDeletedCount,
      richTexts: [...richTexts],
      scene: boardFile.scene,
    };
    const updated = await saveCustomTemplateAsync(newTemplate);
    setCustomTemplates(updated);
    showToast(t.templatesModal.templateSavedToast);
  };

  const handleSelectCustomTemplate = (
    template: KairoCustomTemplate,
    replaceBoard: boolean
  ) => {
    if (!excalidrawAPI) return;
    if (template.scene.files && typeof template.scene.files === "object") {
      const filesList = Object.values(template.scene.files);
      if (filesList.length > 0) {
        excalidrawAPI.addFiles(filesList as never);
      }
    }
    const existing = replaceBoard ? [] : excalidrawAPI.getSceneElements();
    const incoming = (template.scene.elements || []).map((el) => {
      const typed = el as Record<string, unknown>;
      return {
        ...typed,
        id: replaceBoard
          ? typed.id
          : `${String(typed.id || "el")}-${Math.random().toString(36).slice(2, 6)}`,
      };
    });
    excalidrawAPI.updateScene({
      elements: [...existing, ...incoming] as never,
      ...(replaceBoard
        ? { appState: { viewBackgroundColor: "transparent", selectedElementIds: {} } }
        : {}),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    if (replaceBoard) {
      updatePref("backgroundColor", template.backgroundColor);
      updatePref("gridStyle", template.gridStyle);
      setComments([]);
      setRichTexts(template.richTexts || []);
    } else if (template.richTexts?.length) {
      const clonedRts = template.richTexts.map((rt) => ({
        ...rt,
        id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      }));
      setRichTexts((prev) => [...prev, ...clonedRts]);
    }
    setShowTemplates(false);
    showToast(t.status.templateApplied);
  };

  const handleDeleteCustomTemplate = async (id: string) => {
    if (!window.confirm(t.templatesModal.deleteTemplateConfirm)) return;
    const updated = await deleteCustomTemplateAsync(id);
    setCustomTemplates(updated);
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

  const [minimapOpen, setMinimapOpen] = useState(true);

  // Zoom keeping the viewport center fixed.
  const handleZoomBy = (factor: number) => {
    if (!excalidrawAPI) return;
    const st = excalidrawAPI.getAppState();
    const z = st.zoom.value as number;
    const nz = Math.min(30, Math.max(0.1, z * factor));
    const cx = st.width / 2 / z - st.scrollX;
    const cy = st.height / 2 / z - st.scrollY;
    excalidrawAPI.updateScene({
      appState: {
        zoom: { value: nz as never },
        scrollX: st.width / 2 / nz - cx,
        scrollY: st.height / 2 / nz - cy,
      },
    });
  };

  const handleMinimapNavigate = (sx: number, sy: number) => {
    if (!excalidrawAPI) return;
    const st = excalidrawAPI.getAppState();
    const z = st.zoom.value as number;
    excalidrawAPI.updateScene({
      appState: { scrollX: st.width / 2 / z - sx, scrollY: st.height / 2 / z - sy },
    });
  };

  const handleFitToScreen = () => {
    if (!excalidrawAPI) return;
    const els = excalidrawAPI.getSceneElements();
    if (els.length > 0) {
      excalidrawAPI.scrollToContent(undefined, { fitToContent: true, animate: true });
    } else {
      handleResetZoom();
    }
  };

  const loadBoardIntoCanvas = useCallback(
    (target: KairoBoardRecord) => {
      setActiveBoardIdState(target.id);
      setActiveBoardId(target.id);
      setBoardName(target.name);
      updatePref("gridStyle", target.gridStyle || "dots");
      updatePref("backgroundColor", target.backgroundColor || "#f8fafc");
      setComments(target.comments || []);
      setRichTexts(target.richTexts || []);
      setSelectedRichTextId(null);
      setSelectedIds([]);
      prevImagesRef.current = new Map();
      prevBoundArrowsRef.current = new Map();
      setHistoryEntries(loadBoardHistory(target.id));

      if (!excalidrawAPI) return;
      if (target.scene.files && typeof target.scene.files === "object") {
        const filesList = Object.values(target.scene.files);
        if (filesList.length > 0) {
          excalidrawAPI.addFiles(filesList as never);
        }
      }
      excalidrawAPI.updateScene({
        elements: (target.scene.elements || []) as never,
        appState: {
          ...(target.scene.appState || {}),
          viewBackgroundColor: "transparent",
          selectedElementIds: {},
        } as never,
      });
    },
    [excalidrawAPI]
  );

  const handleCreateBoard = () => {
    snapshotCurrentBoard();
    const created = createBoardRecord({
      name: `${t.untitledBoard} ${boards.length + 1}`,
      gridStyle: prefs.gridStyle,
      backgroundColor: prefs.backgroundColor,
    });
    setBoards((prev) => {
      const next = [created, ...prev];
      saveAllBoards(next);
      return next;
    });
    loadBoardIntoCanvas(created);
    setShowBoardsDrawer(false);
  };

  const handleSelectBoard = (id: string) => {
    if (id === activeBoardId) {
      setShowBoardsDrawer(false);
      return;
    }
    const latest = snapshotCurrentBoard();
    const target = latest.find((b) => b.id === id) || boards.find((b) => b.id === id);
    if (target) {
      loadBoardIntoCanvas(target);
    }
    setShowBoardsDrawer(false);
  };

  const handleDuplicateBoard = (id: string) => {
    const latest = snapshotCurrentBoard();
    const source = latest.find((b) => b.id === id) || boards.find((b) => b.id === id);
    if (!source) return;
    const copy = createBoardRecord({
      name: `${source.name || t.untitledBoard} ${t.boardsDrawer.copySuffix}`,
      gridStyle: source.gridStyle,
      backgroundColor: source.backgroundColor,
      board: {
        ...source,
        name: `${source.name || t.untitledBoard} ${t.boardsDrawer.copySuffix}`,
        updatedAt: new Date().toISOString(),
      },
    });
    setBoards((prev) => {
      const next = [copy, ...prev];
      saveAllBoards(next);
      return next;
    });
    loadBoardIntoCanvas(copy);
  };

  const handleToggleFavoriteBoard = (id: string) => {
    setBoards((prev) => {
      const next = prev.map((b) =>
        b.id === id ? { ...b, favorite: !b.favorite } : b
      );
      saveAllBoards(next);
      return next;
    });
  };

  const handleDeleteBoard = (id: string) => {
    if (boards.length <= 1) return;
    if (!window.confirm(t.boardsDrawer.deleteConfirm)) return;
    const remaining = boards.filter((b) => b.id !== id);
    setBoards(remaining);
    saveAllBoards(remaining);
    if (id === activeBoardId && remaining[0]) {
      loadBoardIntoCanvas(remaining[0]);
    }
  };

  const handleNewBoard = () => {
    handleCreateBoard();
  };

  const handleSaveManualHistory = () => {
    if (!excalidrawAPI) return;
    const boardFile = buildKairoFile({
      name: boardName,
      gridStyle: prefs.gridStyle,
      backgroundColor: prefs.backgroundColor,
      comments,
      richTexts,
      api: excalidrawAPI,
    });
    const nonDeleted = (boardFile.scene.elements || []).filter(
      (el) => !(el as { isDeleted?: boolean })?.isDeleted
    ).length;
    const now = Date.now();
    lastHistoryAtRef.current = now;
    const entry: KairoHistoryEntry = {
      id: `hist-${now}-${Math.random().toString(36).slice(2, 6)}`,
      boardId: activeBoardId,
      label: t.historyDrawer.manualSnapshot,
      createdAt: new Date(now).toISOString(),
      elementCount: nonDeleted,
      backgroundColor: prefs.backgroundColor,
      gridStyle: prefs.gridStyle,
      comments,
      scene: boardFile.scene,
    };
    setHistoryEntries(pushBoardHistory(entry));
    showToast(t.historyDrawer.savedToast);
  };

  const handleRestoreHistory = (entry: KairoHistoryEntry) => {
    if (!excalidrawAPI) return;
    updatePref("backgroundColor", entry.backgroundColor);
    updatePref("gridStyle", entry.gridStyle);
    setComments(entry.comments || []);
    setSelectedIds([]);
    prevImagesRef.current = new Map();

    if (entry.scene.files && typeof entry.scene.files === "object") {
      const filesList = Object.values(entry.scene.files);
      if (filesList.length > 0) {
        excalidrawAPI.addFiles(filesList as never);
      }
    }
    excalidrawAPI.updateScene({
      elements: (entry.scene.elements || []) as never,
      appState: {
        ...(entry.scene.appState || {}),
        viewBackgroundColor: "transparent",
        selectedElementIds: {},
      } as never,
    });
    setShowHistoryDrawer(false);
    showToast(t.historyDrawer.restoredToast);
  };

  const handleClearBoard = () => {
    if (!excalidrawAPI) return;
    if (!window.confirm(t.menu.clearBoardConfirm)) return;
    excalidrawAPI.updateScene({ elements: [] });
    setComments([]);
    setRichTexts([]);
    setSelectedRichTextId(null);
  };

  const handleSaveKairo = () => {
    if (!excalidrawAPI) return;
    const boardFile = buildKairoFile({
      name: boardName,
      gridStyle: prefs.gridStyle,
      backgroundColor: prefs.backgroundColor,
      comments,
      richTexts,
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
    (elements: readonly unknown[], appState: AppState, _files: BinaryFiles) => {
      // Keep Kairo's toolbar active highlight synced whenever Excalidraw switches tools
      const exToolType = appState.activeTool?.type;
      if (exToolType && exToolType !== lastExcalidrawToolRef.current) {
        lastExcalidrawToolRef.current = exToolType;
        if (exToolType === "selection") {
          const curTool = activeToolRef.current;
          const curDraw = drawPresetRef.current;
          const keepCustomSelectionOverlay =
            curTool === "text" ||
            curTool === "comment" ||
            (curTool === "draw" &&
              (curDraw === "precisionEraser" || curDraw === "strokeEraser" || curDraw === "lasso"));
          if (!keepCustomSelectionOverlay && curTool !== "select") {
            setActiveTool("select");
          }
        } else if (exToolType === "hand") {
          setActiveTool("hand");
        } else if (
          exToolType === "rectangle" ||
          exToolType === "ellipse" ||
          exToolType === "diamond" ||
          exToolType === "arrow" ||
          exToolType === "line"
        ) {
          setActiveShape(exToolType);
          setActiveTool("shapes");
        } else if (exToolType === "freedraw") {
          setActiveTool("draw");
        } else if (exToolType === "eraser") {
          setDrawPreset("eraser");
          setActiveTool("draw");
        } else if (exToolType === "frame") {
          setActiveTool("frame");
        }
      }

      // Sticky notes: keep the font auto-fitted to the note (deferred, never update inside onChange)
      if (excalidrawAPI) queueMicrotask(() => fitStickyNotes(excalidrawAPI)); // microtask: runs before paint, no flicker while typing

      // Arrow ↔ image rules (edge stop / "enter image" anchors). Deferred: never update inside onChange.
      if (excalidrawAPI && elements.some((e) => (e as { type?: string }).type === "arrow")) {
        setTimeout(() => {
          const next = reconcileArrowAnchors(
            excalidrawAPI.getSceneElements() as unknown as AEl[],
            excalidrawAPI.getAppState().cursorButton === "down",
            pointerSceneRef.current
          );
          if (next) {
            excalidrawAPI.updateScene({
              elements: next as never,
              captureUpdate: CaptureUpdateAction.NEVER,
            });
          }
        }, 0);
      }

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
      const editingText = (
        appState as unknown as {
          editingTextElement?: { id?: string; containerId?: string | null } | null;
        }
      ).editingTextElement;
      if (editingText?.id) {
        const targetId = editingText.containerId || editingText.id;
        if (!nextSelected.includes(targetId)) {
          nextSelected.push(targetId);
        }
      }
      setSelectedIds((prev) => {
        if (
          prev.length === nextSelected.length &&
          prev.every((id, i) => id === nextSelected[i])
        ) {
          return prev;
        }
        return nextSelected;
      });

      const typedEls = elements as readonly RawFreedrawElement[];

      // Smart Drawing: when user finishes a freehand stroke in "smart" mode, convert to clean shape
      if (activeToolRef.current === "draw" && drawPresetRef.current === "smart") {
        const activeNew = appState.newElement as RawFreedrawElement | null;
        if (activeNew && activeNew.type === "freedraw") {
          pendingSmartIdRef.current = activeNew.id;
        } else if (!activeNew && pendingSmartIdRef.current && excalidrawAPI) {
          const targetId = pendingSmartIdRef.current;
          pendingSmartIdRef.current = null;
          const finished = typedEls.find(
            (el) => el.id === targetId && !el.isDeleted && el.type === "freedraw"
          );
          if (finished) {
            const smartShapes = recognizeSmartShape(finished);
            if (smartShapes && smartShapes.length > 0) {
              const replaced = [
                ...typedEls.filter((el) => el.id !== targetId),
                ...(smartShapes as RawFreedrawElement[]),
              ];
              excalidrawAPI.updateScene({ elements: replaced as never });
              return;
            }
          }
        }
      } else {
        pendingSmartIdRef.current = null;
      }

      // Prevent dragging a connected arrow as a whole object off its bound element (Miro behavior):
      // Only dragging the start/end handles or poles can edit its structure!
      const nextArrowMap = new Map<
        string,
        {
          x: number;
          y: number;
          pointsKey: string;
          startBinding: unknown;
          endBinding: unknown;
        }
      >();
      let didRevertWholeArrowDrag = false;
      const selectedIdSetForArrows = new Set(nextSelected);

      const guardedEls = typedEls.map((el) => {
        if (el.isDeleted || (el.type !== "arrow" && el.type !== "line")) return el;
        const arrowEl = el as RawFreedrawElement & {
          startBinding?: { elementId?: string } | null;
          endBinding?: { elementId?: string } | null;
        };
        const ptsKey = (arrowEl.points || []).map((p) => `${Math.round(p[0])},${Math.round(p[1])}`).join(";");
        const prev = prevBoundArrowsRef.current.get(el.id);

        const prevHadBinding = Boolean(prev?.startBinding || prev?.endBinding);
        const startBoundId = (prev?.startBinding as { elementId?: string } | null)?.elementId;
        const endBoundId = (prev?.endBinding as { elementId?: string } | null)?.elementId;
        const movingWithBoundTarget =
          (startBoundId && selectedIdSetForArrows.has(startBoundId)) ||
          (endBoundId && selectedIdSetForArrows.has(endBoundId));

        if (
          prev &&
          prevHadBinding &&
          !isEditingArrowViaHandleRef.current &&
          !isSyncingAttachedRef.current &&
          !movingWithBoundTarget &&
          selectedIdSetForArrows.has(el.id) &&
          ptsKey === prev.pointsKey &&
          (Math.abs(el.x - prev.x) > 0.5 || Math.abs(el.y - prev.y) > 0.5)
        ) {
          didRevertWholeArrowDrag = true;
          nextArrowMap.set(el.id, prev);
          return {
            ...arrowEl,
            x: prev.x,
            y: prev.y,
            startBinding: prev.startBinding,
            endBinding: prev.endBinding,
            version: (el.version ?? 0) + 1,
            versionNonce: Math.floor(Math.random() * 2_000_000_000),
          };
        }

        nextArrowMap.set(el.id, {
          x: el.x,
          y: el.y,
          pointsKey: ptsKey,
          startBinding: arrowEl.startBinding ?? null,
          endBinding: arrowEl.endBinding ?? null,
        });
        return el;
      });
      prevBoundArrowsRef.current = nextArrowMap;

      if (didRevertWholeArrowDrag && excalidrawAPI) {
        isSyncingAttachedRef.current = true;
        excalidrawAPI.updateScene({ elements: guardedEls as never });
        window.requestAnimationFrame(() => {
          isSyncingAttachedRef.current = false;
        });
        return;
      }

      // Miro-style smart attachment: when an image moves, move annotations drawn on top of it
      const nextImageMap = new Map<
        string,
        { x: number; y: number; width: number; height: number }
      >();
      const movedImages: {
        id: string;
        index: number;
        prev: { x: number; y: number; width: number; height: number };
        dx: number;
        dy: number;
      }[] = [];

      typedEls.forEach((el, idx) => {
        if (el.isDeleted || el.type !== "image") return;
        nextImageMap.set(el.id, {
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
        });
        const prev = prevImagesRef.current.get(el.id);
        if (
          prev &&
          Math.abs(el.width - prev.width) < 0.5 &&
          Math.abs(el.height - prev.height) < 0.5
        ) {
          const dx = el.x - prev.x;
          const dy = el.y - prev.y;
          if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
            movedImages.push({ id: el.id, index: idx, prev, dx, dy });
          }
        }
      });
      prevImagesRef.current = nextImageMap;

      if (movedImages.length > 0 && excalidrawAPI && !isSyncingAttachedRef.current) {
        const selectedSet = new Set(nextSelected);
        let didMoveAny = false;
        const nextElements = typedEls.map((el, idx) => {
          if (
            el.isDeleted ||
            el.locked ||
            el.type === "image" ||
            el.type === "frame" ||
            selectedSet.has(el.id) ||
            isNoteOrNoteText(el, typedEls) // notes never stick to images
          ) {
            return el;
          }
          const cx = el.x + el.width / 2;
          const cy = el.y + el.height / 2;
          for (const img of movedImages) {
            if (
              idx > img.index &&
              cx >= img.prev.x &&
              cx <= img.prev.x + img.prev.width &&
              cy >= img.prev.y &&
              cy <= img.prev.y + img.prev.height
            ) {
              didMoveAny = true;
              return {
                ...el,
                x: el.x + img.dx,
                y: el.y + img.dy,
                version: (el.version ?? 0) + 1,
                versionNonce: Math.floor(Math.random() * 2_000_000_000),
              };
            }
          }
          return el;
        });

        // Also move pinned comments located on top of the moved image
        setComments((prevComments) => {
          let changed = false;
          const updatedComments = prevComments.map((c) => {
            for (const img of movedImages) {
              if (
                c.x >= img.prev.x &&
                c.x <= img.prev.x + img.prev.width &&
                c.y >= img.prev.y &&
                c.y <= img.prev.y + img.prev.height
              ) {
                changed = true;
                return { ...c, x: c.x + img.dx, y: c.y + img.dy };
              }
            }
            return c;
          });
          return changed ? updatedComments : prevComments;
        });

        if (didMoveAny) {
          isSyncingAttachedRef.current = true;
          excalidrawAPI.updateScene({ elements: nextElements as never });
          window.requestAnimationFrame(() => {
            isSyncingAttachedRef.current = false;
          });
        }
      }

      if (nextSelected.length > 0) {
        const selSet = new Set(nextSelected);
        const sig = typedEls
          .filter((el) => selSet.has(el.id))
          .map((el) => `${el.id}:${el.version ?? 0}:${el.versionNonce ?? 0}`)
          .join("|");
        if (sig !== lastSelectedSigRef.current) {
          lastSelectedSigRef.current = sig;
          setSceneTick((n) => n + 1);
        }
      } else if (lastSelectedSigRef.current !== "") {
        lastSelectedSigRef.current = "";
      }

      const elemsSig = `${typedEls.length}:${typedEls.reduce(
        (acc, el) => acc + (el.version ?? 0),
        0
      )}`;
      if (elemsSig !== lastElementsSigRef.current) {
        lastElementsSigRef.current = elemsSig;
        scheduleAutosave();
      }
    },
    [excalidrawAPI, scheduleAutosave]
  );

  const gridStyleCss = useMemo<React.CSSProperties | null>(
    () => buildGridStyle(prefs, viewport),
    [prefs.gridStyle, prefs.gridSize, prefs.backgroundColor, viewport]
  );

  const initialData = useMemo(() => {
    const active = initialBoardsState.active;
    if (active?.scene) {
      return {
        elements: active.scene.elements as never,
        appState: {
          ...(active.scene.appState || {}),
          viewBackgroundColor: "transparent",
        },
        files: (active.scene.files || {}) as never,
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
    <div className="kairo-app" data-theme={prefs.uiTheme}>
      <div
        className="kairo-bg-layer"
        style={{
          backgroundColor: prefs.backgroundColor,
          ...(gridStyleCss || {}),
        }}
      />

      <div
        className={`kairo-canvas-host ${activeTool === "draw" && drawPreset === "eraser" ? "kairo-eraser-active" : ""}`}
        onDoubleClickCapture={(e) => {
          if (!excalidrawAPI || activeTool !== "select") return;
          const sx = e.clientX / viewport.zoom - viewport.scrollX;
          const sy = e.clientY / viewport.zoom - viewport.scrollY;
          const els = excalidrawAPI.getSceneElements() as unknown as {
            id: string;
            type: string;
            x: number;
            y: number;
            width: number;
            height: number;
            isDeleted?: boolean;
            locked?: boolean;
          }[];
          for (let i = els.length - 1; i >= 0; i--) {
            const el = els[i];
            if (el.isDeleted || el.locked || el.type !== "image") continue;
            if (
              sx >= el.x &&
              sx <= el.x + el.width &&
              sy >= el.y &&
              sy <= el.y + el.height
            ) {
              e.stopPropagation();
              setCroppingImageId(el.id);
              break;
            }
          }
        }}
      >
        <Excalidraw
          excalidrawAPI={handleExcalidrawAPI}
          initialData={initialData}
          langCode={prefs.language === "pt-BR" ? "pt-BR" : "en"}
          onChange={handleExcalidrawChange}
          UIOptions={EXCALIDRAW_UI_OPTIONS}
        />
      </div>

      <RichTextLayer
        t={t}
        items={richTexts}
        selectedId={selectedRichTextId}
        viewport={viewport}
        toolbarAtTop={prefs.toolbarPosition === "top"}
        onSelect={(id) => {
          setSelectedRichTextId(id);
          if (id && excalidrawAPI) {
            excalidrawAPI.updateScene({ appState: { selectedElementIds: {} } });
          }
        }}
        onUpdate={handleUpdateRichText}
        onDuplicate={handleDuplicateRichText}
        onDelete={handleDeleteRichText}
      />

      <NoteBadges t={t} api={excalidrawAPI} viewport={viewport} sceneTick={sceneTick} />

      <ElementToolbar
        t={t}
        api={excalidrawAPI}
        selectedIds={selectedIds}
        toolbarAtTop={prefs.toolbarPosition === "top"}
        sceneTick={sceneTick}
        onStartCropImage={(id) => setCroppingImageId(id)}
        onAddCommentAt={(sx, sy) => {
          const text = window.prompt(t.comments.placeholder);
          if (text && text.trim()) {
            handleAddComment(sx, sy, text.trim());
          }
        }}
      />

      {croppingImageId && (
        <ImageCropOverlay
          t={t}
          api={excalidrawAPI}
          imageId={croppingImageId}
          viewport={viewport}
          onClose={() => setCroppingImageId(null)}
        />
      )}

      <QuickConnectors
        t={t}
        api={excalidrawAPI}
        selectedIds={selectedIds}
        viewport={viewport}
        sceneTick={sceneTick}
        darkBg={isDarkColor(prefs.backgroundColor)}
        enabled={activeTool === "select"}
        onArrowEditActiveChange={(active) => {
          isEditingArrowViaHandleRef.current = active;
        }}
      />

      <TopBar
        t={t}
        boardName={boardName}
        onBoardNameChange={setBoardName}
        language={prefs.language}
        onLanguageChange={(lang: Language) => updatePref("language", lang)}
        gridStyle={prefs.gridStyle}
        onGridStyleChange={(style: GridStyle) => updatePref("gridStyle", style)}
        gridSize={prefs.gridSize}
        onGridSizeChange={(size: number) => updatePref("gridSize", size)}
        backgroundColor={prefs.backgroundColor}
        onBackgroundColorChange={handleBackgroundColorChange}
        toolbarPosition={prefs.toolbarPosition}
        onToolbarPositionChange={(pos: ToolbarPosition) =>
          updatePref("toolbarPosition", pos)
        }
        toolbarScale={prefs.toolbarScale}
        onToolbarScaleChange={(scale: number) => updatePref("toolbarScale", scale)}
        showToolDescriptions={prefs.showToolDescriptions}
        onToggleDescriptions={() =>
          updatePref("showToolDescriptions", !prefs.showToolDescriptions)
        }
        uiTheme={prefs.uiTheme}
        onToggleUiTheme={() =>
          updatePref("uiTheme", prefs.uiTheme === "dark" ? "light" : "dark")
        }
        zoomPercent={Math.round(viewport.zoom * 100)}
        onResetZoom={handleResetZoom}
        onFitToScreen={handleFitToScreen}
        onZoomBy={handleZoomBy}
        minimapOpen={minimapOpen}
        onToggleMinimap={() => setMinimapOpen((v) => !v)}
        onOpenBoards={() => {
          snapshotCurrentBoard();
          setShowBoardsDrawer(true);
        }}
        onOpenHistory={() => {
          setHistoryEntries(loadBoardHistory(activeBoardId));
          setShowHistoryDrawer(true);
        }}
        onNewBoard={handleNewBoard}
        onDuplicateActiveBoard={() => handleDuplicateBoard(activeBoardId)}
        onSaveAsTemplate={() => void handleSaveCurrentAsTemplate()}
        onClearBoard={handleClearBoard}
        onImportKairo={() => fileInputRef.current?.click()}
        onSaveKairo={handleSaveKairo}
        onExportPdf={handleExportPdf}
        onExportPng={handleExportPng}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />

      {minimapOpen && (
        <Minimap api={excalidrawAPI} viewport={viewport} onNavigate={handleMinimapNavigate} />
      )}

      <FloatingToolbar
        t={t}
        position={prefs.toolbarPosition}
        toolbarScale={prefs.toolbarScale}
        activeTool={activeTool}
        openSubmenu={openSubmenu}
        showToolDescriptions={prefs.showToolDescriptions}
        activeShape={activeShape}
        drawPreset={drawPreset}
        drawSlots={prefs.drawSlots}
        activeSlotIndex={activeSlotIndex}
        onSelectTool={handleSelectTool}
        onCloseSubmenu={() => !heldSticker && setOpenSubmenu(null)}
        onInsertBlock={handleInsertBlock}
        onInsertSticky={handleInsertSticky}
        onInsertStickyPad={handleInsertStickyPad}
        onSelectShape={handleSelectShape}
        onSelectDrawPreset={handleSelectDrawPreset}
        onSelectDrawSlot={handleSelectDrawSlot}
        onUpdateDrawSlot={handleUpdateDrawSlot}
        onSelectFramePreset={handleSelectFramePreset}
        language={prefs.language}
        onInsertSticker={handleInsertSticker}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />

      {heldSticker && (
        <StickerHold
          key={`${heldSticker.sticker.id}-${heldSticker.origin.x}-${heldSticker.origin.y}`}
          sticker={heldSticker.sticker}
          lang={prefs.language === "pt-BR" ? "pt" : "en"}
          origin={heldSticker.origin}
          hint={t.stickers.holdHint}
          onPlace={handlePlaceSticker}
          onDone={() => setHeldSticker(null)}
        />
      )}

      {activeTool === "text" && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 24,
            cursor: "text",
          }}
          onClick={handlePlaceTextClick}
        />
      )}

      {activeTool === "draw" &&
        (drawPreset === "eraser" ||
          drawPreset === "precisionEraser" ||
          drawPreset === "strokeEraser" ||
          drawPreset === "lasso") && (
          <DrawOverlay
            mode={drawPreset}
            eraserRadius={prefs.drawSlots.eraser[activeSlotIndex.eraser].width / 2}
            eraserColor={prefs.drawSlots.eraser[activeSlotIndex.eraser].color}
            api={excalidrawAPI}
            viewport={viewport}
            onLassoComplete={handleLassoComplete}
            onCancel={() => {
              excalidrawAPI?.setActiveTool({ type: "selection" });
              setActiveTool("select");
            }}
          />
        )}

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
          customTemplates={customTemplates}
          onClose={() => setShowTemplates(false)}
          onSelectTemplate={handleSelectTemplate}
          onSelectCustomTemplate={handleSelectCustomTemplate}
          onSaveCurrentAsTemplate={() => void handleSaveCurrentAsTemplate()}
          onDeleteCustomTemplate={(id) => void handleDeleteCustomTemplate(id)}
        />
      )}

      {showBoardsDrawer && (
        <BoardsDrawer
          t={t}
          boards={boards}
          activeBoardId={activeBoardId}
          onClose={() => setShowBoardsDrawer(false)}
          onSelectBoard={handleSelectBoard}
          onCreateBoard={handleCreateBoard}
          onDuplicateBoard={handleDuplicateBoard}
          onToggleFavorite={handleToggleFavoriteBoard}
          onDeleteBoard={handleDeleteBoard}
        />
      )}

      {showHistoryDrawer && (
        <HistoryDrawer
          t={t}
          language={prefs.language}
          entries={historyEntries}
          onClose={() => setShowHistoryDrawer(false)}
          onSaveCheckpoint={handleSaveManualHistory}
          onRestore={handleRestoreHistory}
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
