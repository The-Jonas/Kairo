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
import { STICKERS, stickerDataUrl } from "./data/stickers";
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
import { BoardIconCaptureOverlay } from "./components/BoardIconCaptureOverlay";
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
import { useEdgeAutoPan } from "./hooks/useEdgeAutoPan";
import { SlidesPanel } from "./components/slides/SlidesPanel";
import { PresentationOverlay } from "./components/slides/PresentationOverlay";
import { getOrderedSlides, type SlideFrameEl } from "./components/slides/slideModel";
import { BoardsDrawer } from "./components/BoardsDrawer";
import { HistoryDrawer } from "./components/HistoryDrawer";
import { QuickConnectors } from "./components/QuickConnectors";
import { DrawOverlay } from "./components/DrawOverlay";
import { ImageCropOverlay } from "./components/ImageCropOverlay";
import { RichTextLayer } from "./components/RichTextLayer";
import { QuickInspector, type LayerDirection } from "./components/QuickInspector";
import { CardBadges } from "./components/investigation/CardBadges";
import { CardDetailsDrawer } from "./components/investigation/CardDetailsDrawer";
import { ConnectionFocusOverlay } from "./components/investigation/ConnectionFocusOverlay";
import { BoardSearchBar } from "./components/investigation/BoardSearchBar";
import { createInvestigationCardElements, isInvestigationCard } from "./components/investigation/cardModel";
import type { BoardSearchResult } from "./utils/boardSearch";
import { getElementBox, type GraphEl } from "./utils/connectionGraph";
import { isCardinalAngle, radToDegNormalized } from "./utils/rotation";
import {
  getAttachableCenter,
  isPointInsideRect,
  isRichTextAttachedToImage,
  transformExcalidrawElWithImage,
  transformRichTextWithImage,
  type AttachableExcalidrawEl,
  type ImageRect,
} from "./utils/imageAttachment";
import { recognizeSmartShape, type RawFreedrawElement } from "./utils/drawTools";

import { EXCALIDRAW_UI_OPTIONS, isDarkColor } from "./utils/appHelpers";
import { buildGridStyle } from "./utils/gridStyle";
import { useListAutoContinue } from "./hooks/useListAutoContinue";
import { useArrowKeyPan } from "./hooks/useArrowKeyPan";

const STICKER_ID_SET = new Set(STICKERS.map((s) => s.id));

const isStickerEl = (el: {
  type?: string;
  fileId?: string | null;
  customData?: { kairoSticker?: boolean };
}) => {
  if (el.customData?.kairoSticker) return true;
  if (el.type !== "image" || !el.fileId) return false;
  return STICKER_ID_SET.has(el.fileId.replace(/-(pt|en|pt-BR)$/, ""));
};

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
  const [showSlidesPanel, setShowSlidesPanel] = useState(false);
  const [activeSlideId, setActiveSlideId] = useState<string | null>(null);
  const [presentationIndex, setPresentationIndex] = useState<number | null>(null);
  const [croppingImageId, setCroppingImageId] = useState<string | null>(null);
  const croppingImageIdRef = useRef<string | null>(null);
  croppingImageIdRef.current = croppingImageId;
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [focusSeedIds, setFocusSeedIds] = useState<string[]>([]);
  const [focusDepth, setFocusDepth] = useState<1 | "all">("all");
  const [sceneAngleHud, setSceneAngleHud] = useState<{
    x: number;
    y: number;
    deg: number;
  } | null>(null);
  const angleHudTimerRef = useRef<number | null>(null);
  const prevAnglesRef = useRef<Map<string, number>>(new Map());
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
  const [boardIcon, setBoardIcon] = useState<string | undefined>(
    () => initialBoardsState.active.icon
  );
  const [capturingBoardIcon, setCapturingBoardIcon] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => typeof document !== "undefined" && Boolean(document.fullscreenElement)
  );

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
    } else {
      void document.documentElement.requestFullscreen?.();
    }
  }, []);
  const [comments, setComments] = useState<KairoComment[]>(
    () => initialBoardsState.active.comments || []
  );
  const commentsRef = useRef<KairoComment[]>(comments);
  commentsRef.current = comments;
  const [richTexts, setRichTexts] = useState<KairoRichText[]>(
    () => initialBoardsState.active.richTexts || []
  );
  const richTextsRef = useRef<KairoRichText[]>(richTexts);
  richTextsRef.current = richTexts;
  const [selectedRichTextId, setSelectedRichTextId] = useState<string | null>(null);
  const [multiSelectedRichTextIds, setMultiSelectedRichTextIds] = useState<string[]>([]);
  const multiSelectedRichTextIdsRef = useRef<string[]>([]);
  multiSelectedRichTextIdsRef.current = multiSelectedRichTextIds;
  const multiSelAnchorRef = useRef<{ id: string; x: number; y: number } | null>(null);
  const [autoEditRichTextId, setAutoEditRichTextId] = useState<string | null>(null);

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
  const isPointerDownRef = useRef<boolean>(false);
  const frozenImageAttachmentsRef = useRef<
    Map<string, { exIds: Set<string>; rtIds: Set<string>; commentIds: Set<string> }> | null
  >(null);
  useEffect(() => {
    const onDown = () => {
      isPointerDownRef.current = true;
      frozenImageAttachmentsRef.current = null;
    };
    const onUp = () => {
      isPointerDownRef.current = false;
      frozenImageAttachmentsRef.current = null;
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onUp, true);
    window.addEventListener("blur", onUp);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onUp, true);
      window.removeEventListener("blur", onUp);
    };
  }, []);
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

  // Hydrate full boards (including large embedded images), history, and custom templates from IndexedDB.
  // CRITICAL: wait until excalidrawAPI is ready before hydrating & before enabling autosave,
  // otherwise an early autosave could overwrite IndexedDB with a stale localStorage fallback!
  useEffect(() => {
    if (!excalidrawAPI || idbHydratedRef.current) return;
    let cancelled = false;
    void (async () => {
      try {
        const [idbBoards, idbTemplates] = await Promise.all([
          loadAllBoardsAsync(translations[initialPrefs.language].untitledBoard),
          loadCustomTemplatesAsync(),
        ]);
        if (cancelled) return;
        setCustomTemplates(idbTemplates);
        if (idbBoards.length > 0) {
          boardsRef.current = idbBoards;
          setBoards(idbBoards);
          const savedId = getActiveBoardId();
          const active = idbBoards.find((b) => b.id === savedId) || idbBoards[0];
          if (active) {
            setActiveBoardIdState(active.id);
            setBoardName(active.name);
            setBoardIcon(active.icon);
            setComments(active.comments || []);
            setRichTexts(active.richTexts || []);
            const hist = await loadBoardHistoryAsync(active.id);
            if (!cancelled) setHistoryEntries(hist);
            if (!cancelled && active.scene) {
              if (active.scene.files && typeof active.scene.files === "object") {
                const filesList = Object.values(active.scene.files);
                if (filesList.length > 0) {
                  excalidrawAPI.addFiles(filesList as never);
                }
              }
              const idbEls = active.scene.elements || [];
              excalidrawAPI.updateScene({
                elements: idbEls as never,
                appState: {
                  ...(active.scene.appState || {}),
                  viewBackgroundColor: "transparent",
                } as never,
                captureUpdate: CaptureUpdateAction.NEVER,
              });
            }
          }
        }
      } finally {
        if (!cancelled) {
          idbHydratedRef.current = true;
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [excalidrawAPI, initialPrefs.language]);

  useEffect(() => {
    if (!excalidrawAPI) return;
    const st = excalidrawAPI.getAppState();
    const wantGridMode = Boolean(prefs.snapToGrid);
    const wantGridSize = prefs.gridSize || 28;
    const wantAlign = prefs.alignObjects ?? true;
    if (
      st.viewBackgroundColor !== "transparent" ||
      st.objectsSnapModeEnabled !== wantAlign ||
      st.gridModeEnabled !== wantGridMode ||
      (wantGridMode && st.gridSize !== wantGridSize)
    ) {
      excalidrawAPI.updateScene({
        appState: {
          viewBackgroundColor: "transparent",
          objectsSnapModeEnabled: wantAlign,
          gridModeEnabled: wantGridMode,
          gridSize: wantGridSize,
        },
      });
    }
  }, [excalidrawAPI, prefs.snapToGrid, prefs.gridSize, prefs.alignObjects]);

  // Miro-style Mouse vs Trackpad wheel navigation:
  // In "mouse" mode (or "auto" when a discrete mouse wheel is detected), plain wheel zooms around cursor!
  useEffect(() => {
    if (!excalidrawAPI) return;
    const mode = prefs.inputMode ?? "auto";
    if (mode === "trackpad") return;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (!target || !target.closest(".kairo-canvas-host")) return;
      if (
        target.closest(
          ".kairo-toolbar-dock, .kairo-dropdown, .kairo-submenu, .kairo-et-popover, .kairo-drawer, .kairo-slides-panel, .kairo-search-panel"
        )
      ) {
        return;
      }
      if (mode === "auto") {
        // Trackpads emit small/fractional deltas or horizontal deltaX; mouse wheels emit discrete integer deltaY
        const isLikelyMouse =
          e.deltaX === 0 &&
          Math.abs(e.deltaY) >= 50 &&
          Math.abs(e.deltaY - Math.round(e.deltaY)) < 0.01;
        if (!isLikelyMouse) return;
      }

      e.preventDefault();
      e.stopPropagation();

      const st = excalidrawAPI.getAppState();
      const curZ = st.zoom?.value || 1;
      const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
      const nextZ = Math.max(0.1, Math.min(10, curZ * factor));
      if (Math.abs(nextZ - curZ) < 1e-5) return;

      const cx = e.clientX - (st.offsetLeft ?? 0);
      const cy = e.clientY - (st.offsetTop ?? 0);
      const sceneX = cx / curZ - st.scrollX;
      const sceneY = cy / curZ - st.scrollY;
      const nextScrollX = cx / nextZ - sceneX;
      const nextScrollY = cy / nextZ - sceneY;

      excalidrawAPI.updateScene({
        appState: {
          scrollX: nextScrollX,
          scrollY: nextScrollY,
          zoom: { value: nextZ as never },
        },
      });
      setViewport({ scrollX: nextScrollX, scrollY: nextScrollY, zoom: nextZ });
    };

    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    return () => window.removeEventListener("wheel", onWheel, true);
  }, [excalidrawAPI, prefs.inputMode]);

  const snapshotCurrentBoard = useCallback((): KairoBoardRecord[] => {
    if (!excalidrawAPI || !idbHydratedRef.current) return boardsRef.current;
    const boardFile = buildKairoFile({
      name: boardName,
      icon: boardIcon,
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
    boardIcon,
    prefs.language,
    prefs.gridStyle,
    prefs.backgroundColor,
    comments,
    richTexts,
  ]);

  const scheduleAutosave = useCallback(() => {
    if (!excalidrawAPI || !idbHydratedRef.current) return;
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    autosaveTimerRef.current = window.setTimeout(() => {
      autosaveTimerRef.current = null;
      snapshotCurrentBoard();
    }, 600);
  }, [excalidrawAPI, snapshotCurrentBoard]);

  useEffect(() => {
    scheduleAutosave();
  }, [scheduleAutosave]);

  // Flush any pending autosave immediately when the user switches tabs, closes the browser, or shuts down the PC
  useEffect(() => {
    const flushNow = () => {
      if (!idbHydratedRef.current) return;
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      snapshotCurrentBoard();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushNow();
    };
    window.addEventListener("pagehide", flushNow);
    window.addEventListener("beforeunload", flushNow);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flushNow);
      window.removeEventListener("beforeunload", flushNow);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [snapshotCurrentBoard]);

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
        lastExcalidrawToolRef.current = "eraser";
        excalidrawAPI.setActiveTool({ type: "eraser" });
        return;
      }
      if (preset === "precisionEraser" || preset === "strokeEraser" || preset === "lasso") {
        lastExcalidrawToolRef.current = "selection";
        excalidrawAPI.setActiveTool({ type: "selection" });
        return;
      }

      const slot = slots[preset][slotIndices[preset]];
      lastExcalidrawToolRef.current = "freedraw";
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
        autoWidth: true,
        layer: "back",
        html: "",
        fontFamily: "Inter",
        fontSize: 24,
        lineHeight: 1.15,
        textAlign: "left",
        color: dark ? "#f8fafc" : "#0f172a",
        backgroundColor: "transparent",
        borderColor: "transparent",
        borderWidth: 2,
        opacity: 100,
      };
      setRichTexts((prev) => [...prev, created]);
      setSelectedRichTextId(newId);
      setAutoEditRichTextId(newId);
      if (excalidrawAPI) {
        excalidrawAPI.setActiveTool({ type: "selection" });
        excalidrawAPI.updateScene({ appState: { selectedElementIds: {} } });
      }
      setActiveTool("select");
    },
    [excalidrawAPI, viewport, prefs.backgroundColor]
  );

  const handleUpdateRichText = useCallback(
    (id: string, patch: Partial<KairoRichText>) => {
      setRichTexts((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    []
  );

  const handleDuplicateRichText = useCallback(
    (id: string, at?: { x: number; y: number }): string | void => {
      const newId = `rt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      let created = false;
      setRichTexts((prev) => {
        const src = prev.find((item) => item.id === id);
        if (!src) return prev;
        created = true;
        return [
          ...prev,
          {
            ...src,
            id: newId,
            x: at ? at.x : src.x + 28,
            y: at ? at.y : src.y + 28,
          },
        ];
      });
      setSelectedRichTextId(newId);
      return created ? newId : newId;
    },
    []
  );

  const handleDeleteRichText = useCallback((id: string) => {
    setRichTexts((prev) => prev.filter((item) => item.id !== id));
    setSelectedRichTextId((prev) => (prev === id ? null : prev));
  }, []);

  const handleInsertClueCard = useCallback(() => {
    if (!excalidrawAPI) return;
    const center = getViewportCenter(excalidrawAPI);
    const jitter = (Math.random() - 0.5) * 32;
    const created = createInvestigationCardElements(center.x + jitter, center.y + jitter, {
      title: t.investigation.newCardTitle,
      category: "clue",
      status: "open",
    });
    const firstId = (created[0] as { id?: string } | undefined)?.id;
    const existing = excalidrawAPI.getSceneElements();
    excalidrawAPI.updateScene({
      elements: [...existing, ...created] as never,
      ...(firstId ? { appState: { selectedElementIds: { [firstId]: true } } } : {}),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    excalidrawAPI.setActiveTool({ type: "selection" });
    setActiveTool("select");
    setOpenSubmenu(null);
    if (firstId) setActiveCardId(firstId);
  }, [excalidrawAPI, t.investigation.newCardTitle]);

  const handleInsertBlock = (block: BlockType) => {
    if (!excalidrawAPI) return;
    if (block === "clueCard") {
      handleInsertClueCard();
      return;
    }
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
  useEdgeAutoPan(excalidrawAPI, activeTool !== "hand");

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
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        e.stopPropagation();
        setShowSearch(true);
        return;
      }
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
          if (e.shiftKey) {
            handleSelectDrawPreset("highlighter");
          } else {
            handleSelectDrawPreset(
              drawPreset === "eraser" ||
                drawPreset === "precisionEraser" ||
                drawPreset === "strokeEraser" ||
                drawPreset === "lasso"
                ? "pen"
                : drawPreset
            );
          }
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
        case "i":
          intercept();
          handleInsertClueCard();
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [excalidrawAPI, handleSelectTool, handleSelectShape, handleSelectDrawPreset, handleInsertClueCard, drawPreset]);

  useArrowKeyPan({
    api: excalidrawAPI,
    disabled: presentationIndex !== null,
    isHandToolActive: () => activeToolRef.current === "hand",
    hasExtraSelection: () =>
      Boolean(selectedRichTextId) || multiSelectedRichTextIdsRef.current.length > 0,
    onViewportSync: setViewport,
  });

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

  const [minimapOpen, setMinimapOpen] = useState(false);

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

  const handleNavigateToElement = useCallback(
    (elementId: string, openIfCard = false) => {
      if (!excalidrawAPI) return;
      const els = excalidrawAPI.getSceneElements() as unknown as GraphEl[];
      const target = els.find((el) => !el.isDeleted && el.id === elementId);
      if (!target) return;
      const box = getElementBox(target);
      const cx = (box.minX + box.maxX) / 2;
      const cy = (box.minY + box.maxY) / 2;
      const st = excalidrawAPI.getAppState();
      const z = Math.max(st.zoom.value as number, 0.75);
      excalidrawAPI.updateScene({
        appState: {
          zoom: { value: z as never },
          scrollX: st.width / 2 / z - cx,
          scrollY: st.height / 2 / z - cy,
          selectedElementIds: { [target.id]: true },
        },
      });
      setSelectedRichTextId(null);
      if (openIfCard && isInvestigationCard(target)) {
        setActiveCardId(target.id);
      }
    },
    [excalidrawAPI]
  );

  const handleSelectSearchResult = useCallback(
    (result: BoardSearchResult, openDetails: boolean) => {
      if (!excalidrawAPI) return;
      if (result.kind === "richText") {
        const st = excalidrawAPI.getAppState();
        const z = Math.max(st.zoom.value as number, 0.85);
        excalidrawAPI.updateScene({
          appState: {
            zoom: { value: z as never },
            scrollX: st.width / 2 / z - result.x,
            scrollY: st.height / 2 / z - result.y,
            selectedElementIds: {},
          },
        });
        setSelectedRichTextId(result.id);
        return;
      }
      if (result.kind === "comment") {
        const st = excalidrawAPI.getAppState();
        const z = Math.max(st.zoom.value as number, 0.85);
        excalidrawAPI.updateScene({
          appState: {
            zoom: { value: z as never },
            scrollX: st.width / 2 / z - result.x,
            scrollY: st.height / 2 / z - result.y,
          },
        });
        return;
      }
      handleNavigateToElement(result.id, openDetails);
    },
    [excalidrawAPI, handleNavigateToElement]
  );

  const handleToggleFocusConnections = useCallback((elementId: string) => {
    setFocusSeedIds((prev) => (prev.length === 1 && prev[0] === elementId ? [] : [elementId]));
  }, []);

  /** Estimate scene bounding box of a rich text block for layer overlap & back-layer hit testing. */
  const getRichTextBounds = useCallback((rt: KairoRichText) => {
    const plain = rt.html.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ");
    const lines = plain.split(/\n/);
    const longest = lines.reduce((m, l) => Math.max(m, l.length), 1);
    const estW =
      rt.autoWidth === false
        ? rt.width
        : Math.min(920, Math.max(32, longest * rt.fontSize * 0.58 + 8));
    const estH = Math.max(rt.fontSize * 1.15, lines.length * rt.fontSize * rt.lineHeight + 4);
    return { x1: rt.x, y1: rt.y, x2: rt.x + estW, y2: rt.y + estH };
  }, []);

  /** Sync RichText front/back layers whenever an Excalidraw element (e.g. an image) moves in z-order. */
  const syncRichTextLayersForElements = useCallback(
    (direction: LayerDirection, ids: readonly string[]) => {
      if (!excalidrawAPI || ids.length === 0) return;
      const idSet = new Set(ids);
      const els = excalidrawAPI.getSceneElements() as unknown as GraphEl[];
      const targetBoxes = els
        .filter((el) => !el.isDeleted && idSet.has(el.id))
        .map((el) => getElementBox(el));
      if (targetBoxes.length === 0) return;

      const wantTextBehind = direction === "front" || direction === "forward";
      setRichTexts((prev) => {
        let changed = false;
        const next = prev.map((rt) => {
          const b = getRichTextBounds(rt);
          const overlaps = targetBoxes.some(
            (tb) => !(b.x2 < tb.minX || b.x1 > tb.maxX || b.y2 < tb.minY || b.y1 > tb.maxY)
          );
          if (!overlaps) return rt;
          const nextLayer: "front" | "back" = wantTextBehind ? "back" : "front";
          if ((rt.layer ?? "back") === nextLayer) return rt;
          changed = true;
          return { ...rt, layer: nextLayer };
        });
        return changed ? next : prev;
      });
    },
    [excalidrawAPI, getRichTextBounds]
  );

  const handleInspectorOpacity = useCallback(
    (value: number) => {
      if (selectedRichTextId) {
        handleUpdateRichText(selectedRichTextId, { opacity: value });
        return;
      }
      if (!excalidrawAPI || selectedIds.length === 0) return;
      const selSet = new Set(selectedIds);
      const next = (excalidrawAPI.getSceneElements() as unknown as {
        id: string;
        containerId?: string | null;
        version?: number;
      }[]).map((el) =>
        selSet.has(el.id) || (el.containerId && selSet.has(el.containerId))
          ? {
              ...el,
              opacity: value,
              version: (el.version ?? 0) + 1,
              versionNonce: Math.floor(Math.random() * 2_000_000_000),
              updated: Date.now(),
            }
          : el
      );
      excalidrawAPI.updateScene({
        elements: next as never,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [selectedRichTextId, handleUpdateRichText, excalidrawAPI, selectedIds]
  );

  const handleInspectorLayerOrder = useCallback(
    (direction: LayerDirection) => {
      if (selectedRichTextId) {
        const nextLayer: "front" | "back" =
          direction === "back" || direction === "backward" ? "back" : "front";
        handleUpdateRichText(selectedRichTextId, { layer: nextLayer });
        return;
      }
      if (!excalidrawAPI || selectedIds.length === 0) return;
      const current = excalidrawAPI.getSceneElements() as unknown as {
        id: string;
        isDeleted?: boolean;
        containerId?: string | null;
        version?: number;
        index?: string;
      }[];
      const groupSet = new Set<string>(selectedIds);
      for (const el of current) {
        if (el.containerId && groupSet.has(el.containerId)) groupSet.add(el.id);
      }
      const moving = current.filter((el) => groupSet.has(el.id));
      if (moving.length === 0) return;

      let reordered: typeof current = current;
      if (direction === "back") {
        reordered = [...moving, ...current.filter((el) => !groupSet.has(el.id))];
      } else if (direction === "front") {
        reordered = [...current.filter((el) => !groupSet.has(el.id)), ...moving];
      } else if (direction === "backward") {
        const firstIdx = current.findIndex((el) => groupSet.has(el.id));
        if (firstIdx > 0) {
          let targetIdx = firstIdx - 1;
          while (targetIdx > 0 && current[targetIdx].isDeleted) targetIdx--;
          const prevEl = current[targetIdx];
          if (prevEl?.containerId) {
            const cIdx = current.findIndex((el) => el.id === prevEl.containerId);
            if (cIdx >= 0 && cIdx < targetIdx) targetIdx = cIdx;
          }
          const rest = current.filter((el) => !groupSet.has(el.id));
          const insertAt = rest.findIndex((el) => el.id === current[targetIdx].id);
          if (insertAt >= 0) {
            reordered = [...rest.slice(0, insertAt), ...moving, ...rest.slice(insertAt)];
          }
        }
      } else {
        let lastIdx = -1;
        for (let i = current.length - 1; i >= 0; i--) {
          if (groupSet.has(current[i].id)) {
            lastIdx = i;
            break;
          }
        }
        if (lastIdx >= 0 && lastIdx < current.length - 1) {
          let targetIdx = lastIdx + 1;
          while (targetIdx < current.length - 1 && current[targetIdx].isDeleted) targetIdx++;
          const nextEl = current[targetIdx];
          for (let i = targetIdx + 1; i < current.length; i++) {
            if (current[i].containerId === nextEl.id) targetIdx = i;
          }
          const rest = current.filter((el) => !groupSet.has(el.id));
          const insertAfter = rest.findIndex((el) => el.id === current[targetIdx].id);
          if (insertAfter >= 0) {
            reordered = [...rest.slice(0, insertAfter + 1), ...moving, ...rest.slice(insertAfter + 1)];
          }
        }
      }

      const finalized = reordered.map((el) => {
        const { index: _ignored, ...withoutIndex } = el;
        void _ignored;
        return {
          ...withoutIndex,
          version: (el.version ?? 0) + 1,
          versionNonce: Math.floor(Math.random() * 2_000_000_000),
          updated: Date.now(),
        };
      });

      excalidrawAPI.updateScene({
        elements: finalized as never,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      syncRichTextLayersForElements(direction, selectedIds);
    },
    [selectedRichTextId, handleUpdateRichText, excalidrawAPI, selectedIds, syncRichTextLayersForElements]
  );

  const handleInspectorDuplicate = useCallback(() => {
    if (selectedRichTextId) {
      handleDuplicateRichText(selectedRichTextId);
      return;
    }
    if (!excalidrawAPI || selectedIds.length === 0) return;
    const all = excalidrawAPI.getSceneElements() as unknown as {
      id: string;
      x: number;
      y: number;
      isDeleted?: boolean;
      containerId?: string | null;
      boundElements?: readonly { id: string; type: string }[] | null;
    }[];
    const selSet = new Set(selectedIds);
    const toClone = all.filter(
      (el) => !el.isDeleted && (selSet.has(el.id) || (el.containerId && selSet.has(el.containerId)))
    );
    if (toClone.length === 0) return;
    const idMap = new Map<string, string>();
    toClone.forEach((el) => {
      idMap.set(el.id, `${el.id}-dup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    });
    const clones = toClone.map((el) => ({
      ...el,
      id: idMap.get(el.id)!,
      x: el.x + 24,
      y: el.y + 24,
      containerId: el.containerId ? idMap.get(el.containerId) ?? null : null,
      boundElements: el.boundElements
        ? el.boundElements
            .filter((b) => idMap.has(b.id))
            .map((b) => ({ ...b, id: idMap.get(b.id)! }))
        : null,
      version: 1,
      versionNonce: Math.floor(Math.random() * 2_000_000_000),
      updated: Date.now(),
    }));
    const newSelected: Record<string, true> = {};
    clones.forEach((c) => {
      if (!c.containerId) newSelected[c.id] = true;
    });
    excalidrawAPI.updateScene({
      elements: [...all, ...clones] as never,
      appState: { selectedElementIds: newSelected },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  }, [selectedRichTextId, handleDuplicateRichText, excalidrawAPI, selectedIds]);

  const handleInspectorToggleLock = useCallback(() => {
    if (!excalidrawAPI || selectedIds.length === 0) return;
    const selSet = new Set(selectedIds);
    const all = excalidrawAPI.getSceneElements() as unknown as {
      id: string;
      locked?: boolean;
      containerId?: string | null;
      version?: number;
    }[];
    const primary = all.find((el) => selSet.has(el.id));
    if (!primary) return;
    const nextLocked = !primary.locked;
    const next = all.map((el) =>
      selSet.has(el.id) || (el.containerId && selSet.has(el.containerId))
        ? {
            ...el,
            locked: nextLocked,
            version: (el.version ?? 0) + 1,
            versionNonce: Math.floor(Math.random() * 2_000_000_000),
            updated: Date.now(),
          }
        : el
    );
    excalidrawAPI.updateScene({
      elements: next as never,
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  }, [excalidrawAPI, selectedIds]);

  const handleInspectorDelete = useCallback(() => {
    if (selectedRichTextId) {
      handleDeleteRichText(selectedRichTextId);
      return;
    }
    if (!excalidrawAPI || selectedIds.length === 0) return;
    const selSet = new Set(selectedIds);
    const next = (excalidrawAPI.getSceneElements() as unknown as {
      id: string;
      containerId?: string | null;
      version?: number;
    }[]).map((el) =>
      selSet.has(el.id) || (el.containerId && selSet.has(el.containerId))
        ? {
            ...el,
            isDeleted: true,
            version: (el.version ?? 0) + 1,
            versionNonce: Math.floor(Math.random() * 2_000_000_000),
            updated: Date.now(),
          }
        : el
    );
    excalidrawAPI.updateScene({
      elements: next as never,
      appState: { selectedElementIds: {} },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  }, [selectedRichTextId, handleDeleteRichText, excalidrawAPI, selectedIds]);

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
      setBoardIcon(target.icon);
      updatePref("gridStyle", target.gridStyle || "dots");
      updatePref("backgroundColor", target.backgroundColor || "#f8fafc");
      setComments(target.comments || []);
      setRichTexts(target.richTexts || []);
      setSelectedRichTextId(null);
      setSelectedIds([]);
      setActiveCardId(null);
      setFocusSeedIds([]);
      setShowSearch(false);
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

  const handleRenameBoardById = (id: string, nextName: string) => {
    const clean = nextName.trim() || t.untitledBoard;
    setBoards((prev) => {
      const next = prev.map((b) =>
        b.id === id ? { ...b, name: clean, updatedAt: new Date().toISOString() } : b
      );
      saveAllBoards(next);
      return next;
    });
    if (id === activeBoardId) {
      setBoardName(clean);
    }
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
      icon: boardIcon,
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
    setActiveCardId(null);
    setFocusSeedIds([]);
  };

  const handleSaveKairo = () => {
    if (!excalidrawAPI) return;
    const boardFile = buildKairoFile({
      name: boardName,
      icon: boardIcon,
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
      setRichTexts(board.richTexts || []);
      setSelectedRichTextId(null);
      setMultiSelectedRichTextIds([]);
      multiSelAnchorRef.current = null;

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
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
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

  // Marquee selection on empty canvas also selects KairoRichText words (and Delete removes them together)
  useEffect(() => {
    if (!excalidrawAPI || activeTool !== "select") return;
    let marqueeStart: { sx: number; sy: number; cx: number; cy: number } | null = null;

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as HTMLElement)?.tagName !== "CANVAS") return;
      const st = excalidrawAPI.getAppState();
      if (st.activeTool.type !== "selection" || st.editingTextElement) return;
      const z = st.zoom.value;
      const sx = (e.clientX - st.offsetLeft) / z - st.scrollX;
      const sy = (e.clientY - st.offsetTop) / z - st.scrollY;
      const els = excalidrawAPI.getSceneElements() as unknown as GraphEl[];
      const hitAnyEx = els.some((el) => {
        if (el.isDeleted || el.containerId) return false;
        const b = getElementBox(el);
        return sx >= b.minX && sx <= b.maxX && sy >= b.minY && sy <= b.maxY;
      });
      if (hitAnyEx) {
        marqueeStart = null;
        return;
      }
      marqueeStart = { sx, sy, cx: e.clientX, cy: e.clientY };
    };

    const onUp = (e: PointerEvent) => {
      if (!marqueeStart) return;
      const start = marqueeStart;
      marqueeStart = null;
      if (Math.hypot(e.clientX - start.cx, e.clientY - start.cy) < 8) {
        if (multiSelectedRichTextIdsRef.current.length > 0) {
          setMultiSelectedRichTextIds([]);
          multiSelAnchorRef.current = null;
        }
        return;
      }
      const st = excalidrawAPI.getAppState();
      const z = st.zoom.value;
      const ex = (e.clientX - st.offsetLeft) / z - st.scrollX;
      const ey = (e.clientY - st.offsetTop) / z - st.scrollY;
      const minX = Math.min(start.sx, ex);
      const maxX = Math.max(start.sx, ex);
      const minY = Math.min(start.sy, ey);
      const maxY = Math.max(start.sy, ey);

      const hitRts = richTextsRef.current
        .filter((rt) => {
          const b = getRichTextBounds(rt);
          return !(b.x2 < minX || b.x1 > maxX || b.y2 < minY || b.y1 > maxY);
        })
        .map((rt) => rt.id);

      window.requestAnimationFrame(() => {
        const selIds = Object.keys(excalidrawAPI.getAppState().selectedElementIds || {}).filter(
          (id) => excalidrawAPI.getAppState().selectedElementIds[id]
        );
        if (hitRts.length === 1 && selIds.length === 0) {
          setMultiSelectedRichTextIds([]);
          multiSelAnchorRef.current = null;
          setSelectedRichTextId(hitRts[0]);
        } else {
          setSelectedRichTextId(null);
          setMultiSelectedRichTextIds(hitRts);
          multiSelAnchorRef.current = null;
        }
      });
    };

    const onKey = (e: KeyboardEvent) => {
      if (multiSelectedRichTextIdsRef.current.length === 0) return;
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
      if (e.key === "Delete" || e.key === "Backspace") {
        const delSet = new Set(multiSelectedRichTextIdsRef.current);
        setRichTexts((prev) => prev.filter((rt) => !delSet.has(rt.id)));
        setMultiSelectedRichTextIds([]);
        multiSelAnchorRef.current = null;
      } else if (e.key === "Escape") {
        setMultiSelectedRichTextIds([]);
        multiSelAnchorRef.current = null;
      }
    };

    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [excalidrawAPI, activeTool, getRichTextBounds]);

  const handleExcalidrawChange = useCallback(
    (elements: readonly unknown[], appState: AppState, _files: BinaryFiles) => {
      // Keep Kairo's toolbar active highlight strictly synced with Excalidraw's real active tool
      const exToolType = appState.activeTool?.type;
      if (exToolType) {
        const curTool = activeToolRef.current;
        const curDraw = drawPresetRef.current;
        if (exToolType === "freedraw") {
          lastExcalidrawToolRef.current = "freedraw";
          if (curTool !== "draw") setActiveTool("draw");
        } else if (exToolType === "eraser") {
          lastExcalidrawToolRef.current = "eraser";
          if (curDraw !== "eraser") setDrawPreset("eraser");
          if (curTool !== "draw") setActiveTool("draw");
        } else if (exToolType === "hand") {
          lastExcalidrawToolRef.current = "hand";
          if (curTool !== "hand") setActiveTool("hand");
        } else if (exToolType !== lastExcalidrawToolRef.current) {
          lastExcalidrawToolRef.current = exToolType;
          if (exToolType === "selection") {
            const keepCustomSelectionOverlay =
              curTool === "text" ||
              curTool === "comment" ||
              (curTool === "draw" &&
                (curDraw === "precisionEraser" || curDraw === "strokeEraser" || curDraw === "lasso"));
            if (!keepCustomSelectionOverlay && curTool !== "select") {
              setActiveTool("select");
            }
          } else if (
            exToolType === "rectangle" ||
            exToolType === "ellipse" ||
            exToolType === "diamond" ||
            exToolType === "arrow" ||
            exToolType === "line"
          ) {
            setActiveShape(exToolType);
            setActiveTool("shapes");
          } else if (exToolType === "frame") {
            setActiveTool("frame");
          }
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

      // Auto-include any KairoRichText sharing a groupId with the selected Excalidraw elements
      const typedAllForMulti = elements as unknown as {
        id: string;
        x: number;
        y: number;
        groupIds?: readonly string[];
        isDeleted?: boolean;
      }[];
      if (nextSelected.length > 0) {
        const nextSelSet = new Set(nextSelected);
        const activeGroupIds = new Set<string>();
        for (const el of typedAllForMulti) {
          if (!el.isDeleted && nextSelSet.has(el.id) && el.groupIds?.length) {
            for (const g of el.groupIds) activeGroupIds.add(g);
          }
        }
        if (activeGroupIds.size > 0) {
          const groupedRtIds = richTextsRef.current
            .filter((rt) => rt.groupId && activeGroupIds.has(rt.groupId))
            .map((rt) => rt.id);
          if (groupedRtIds.length > 0) {
            const curSet = new Set(multiSelectedRichTextIdsRef.current);
            const missing = groupedRtIds.some((id) => !curSet.has(id));
            if (missing) {
              const merged = Array.from(new Set([...multiSelectedRichTextIdsRef.current, ...groupedRtIds]));
              multiSelectedRichTextIdsRef.current = merged;
              setMultiSelectedRichTextIds(merged);
            }
          }
        }
      }

      // Move multi-selected KairoRichText words in lockstep when dragging an Excalidraw multi-selection
      if (multiSelectedRichTextIdsRef.current.length > 0) {
        if (nextSelected.length > 0) {
          const anchorId =
            multiSelAnchorRef.current && nextSelected.includes(multiSelAnchorRef.current.id)
              ? multiSelAnchorRef.current.id
              : nextSelected[0];
          const anchorEl = typedAllForMulti.find((el) => el.id === anchorId && !el.isDeleted);
          if (anchorEl) {
            if (multiSelAnchorRef.current && multiSelAnchorRef.current.id === anchorEl.id) {
              const dx = anchorEl.x - multiSelAnchorRef.current.x;
              const dy = anchorEl.y - multiSelAnchorRef.current.y;
              if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
                const moveSet = new Set(multiSelectedRichTextIdsRef.current);
                setRichTexts((prev) =>
                  prev.map((rt) => (moveSet.has(rt.id) ? { ...rt, x: rt.x + dx, y: rt.y + dy } : rt))
                );
              }
            }
            multiSelAnchorRef.current = { id: anchorEl.id, x: anchorEl.x, y: anchorEl.y };
          }
        } else if (multiSelAnchorRef.current) {
          multiSelAnchorRef.current = null;
          setMultiSelectedRichTextIds([]);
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

      // Live rotation degree indicator when rotating any Excalidraw element (images, shapes, cards, notes)
      const nextAngleMap = new Map<string, number>();
      const selSetForAngle = new Set(nextSelected);
      let rotatedEl: (RawFreedrawElement & { angle?: number }) | null = null;
      for (const el of typedEls) {
        if (el.isDeleted) continue;
        const angle = (el as RawFreedrawElement & { angle?: number }).angle ?? 0;
        nextAngleMap.set(el.id, angle);
        if (!rotatedEl && selSetForAngle.has(el.id)) {
          const prev = prevAnglesRef.current.get(el.id);
          if (prev !== undefined && Math.abs(angle - prev) > 0.0005) {
            rotatedEl = el as RawFreedrawElement & { angle?: number };
          }
        }
      }
      prevAnglesRef.current = nextAngleMap;
      if (rotatedEl) {
        const z = appState.zoom?.value || 1;
        const deg = radToDegNormalized(rotatedEl.angle ?? 0);
        setSceneAngleHud({
          x: (rotatedEl.x + rotatedEl.width / 2 + appState.scrollX) * z,
          y: Math.max(24, (rotatedEl.y + appState.scrollY) * z - 42),
          deg,
        });
        if (angleHudTimerRef.current) window.clearTimeout(angleHudTimerRef.current);
        angleHudTimerRef.current = window.setTimeout(() => setSceneAngleHud(null), 950);
      }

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
        excalidrawAPI.updateScene({
          elements: guardedEls as never,
          captureUpdate: CaptureUpdateAction.NEVER,
        });
        window.requestAnimationFrame(() => {
          isSyncingAttachedRef.current = false;
        });
        return;
      }

      // Miro-style smart attachment: when an image or sticky note moves or resizes,
      // move & scale annotations (drawings, shapes, rich text, comments) on top of it
      const nextImageMap = new Map<string, ImageRect>();
      const changedImages: {
        id: string;
        index: number;
        prev: ImageRect;
        next: ImageRect;
      }[] = [];

      typedEls.forEach((el, idx) => {
        const customData = (el as { customData?: { kairoNote?: string; kairoCard?: unknown } }).customData;
        const kairoNote = customData?.kairoNote;
        const isRegularImage = el.type === "image" && !isStickerEl(el as never) && kairoNote !== "pad";
        const isAttachHost = isRegularImage || kairoNote === "sticky" || Boolean(customData?.kairoCard);
        if (el.isDeleted || !isAttachHost) return;
        const currRect: ImageRect = {
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
        };
        nextImageMap.set(el.id, currRect);
        const prev = prevImagesRef.current.get(el.id);
        if (
          prev &&
          prev.width > 1 &&
          prev.height > 1 &&
          currRect.width > 1 &&
          currRect.height > 1 &&
          croppingImageIdRef.current !== el.id
        ) {
          const moved = Math.abs(currRect.x - prev.x) > 0.1 || Math.abs(currRect.y - prev.y) > 0.1;
          const resized =
            Math.abs(currRect.width - prev.width) > 0.1 ||
            Math.abs(currRect.height - prev.height) > 0.1;
          if (moved || resized) {
            changedImages.push({ id: el.id, index: idx, prev, next: currRect });
          }
        }
      });
      prevImagesRef.current = nextImageMap;

      if (changedImages.length > 0 && excalidrawAPI && !isSyncingAttachedRef.current) {
        const selectedSet = new Set(nextSelected);

        // Freeze which drawings/texts/comments were ALREADY on top of each host when the drag/resize began,
        // so dragging an image or sticky note across unrelated words or drawings never grabs them by the edge.
        let attachMap = frozenImageAttachmentsRef.current;
        if (!attachMap) {
          attachMap = new Map();
          for (const img of changedImages) {
            const exIds = new Set<string>();
            typedEls.forEach((el, idx) => {
              if (
                el.isDeleted ||
                el.locked ||
                el.id === img.id ||
                (el.type === "image" && !isStickerEl(el as never)) ||
                el.type === "frame" ||
                selectedSet.has(el.id) ||
                isNoteOrNoteText(el, typedEls)
              ) {
                return;
              }
              // Skip arrows/lines already bound to this host (Excalidraw updates their endpoints natively)
              if (el.type === "arrow" || el.type === "line") {
                const lineEl = el as RawFreedrawElement & {
                  startBinding?: { elementId?: string } | null;
                  endBinding?: { elementId?: string } | null;
                };
                if (
                  lineEl.startBinding?.elementId === img.id ||
                  lineEl.endBinding?.elementId === img.id
                ) {
                  return;
                }
              }
              const [cx, cy] = getAttachableCenter(el as unknown as AttachableExcalidrawEl);
              if (idx > img.index && isPointInsideRect(cx, cy, img.prev)) {
                exIds.add(el.id);
              }
            });

            const rtIds = new Set<string>();
            for (const rt of richTextsRef.current) {
              if (isRichTextAttachedToImage(rt, img.prev)) {
                rtIds.add(rt.id);
              }
            }

            const commentIds = new Set<string>();
            for (const c of commentsRef.current) {
              if (isPointInsideRect(c.x, c.y, img.prev)) {
                commentIds.add(c.id);
              }
            }

            attachMap.set(img.id, { exIds, rtIds, commentIds });
          }
          if (isPointerDownRef.current) {
            frozenImageAttachmentsRef.current = attachMap;
          }
        }

        let didTransformAny = false;
        const nextElements = typedEls.map((el) => {
          if (el.isDeleted || el.locked || selectedSet.has(el.id)) return el;
          for (const img of changedImages) {
            const attached = attachMap!.get(img.id);
            if (attached?.exIds.has(el.id)) {
              didTransformAny = true;
              return transformExcalidrawElWithImage(
                el as unknown as AttachableExcalidrawEl,
                img.prev,
                img.next
              ) as unknown as RawFreedrawElement;
            }
          }
          return el;
        });

        // Also move & scale ONLY RichText overlays that were already on top of the image at drag start
        const hasAnyRt = changedImages.some((img) => (attachMap!.get(img.id)?.rtIds.size ?? 0) > 0);
        if (hasAnyRt) {
          setRichTexts((prevRichTexts) => {
            let changed = false;
            const updatedRichTexts = prevRichTexts.map((rt) => {
              for (const img of changedImages) {
                if (attachMap!.get(img.id)?.rtIds.has(rt.id)) {
                  const transformed = transformRichTextWithImage(rt, img.prev, img.next, true);
                  if (transformed) {
                    changed = true;
                    return transformed;
                  }
                }
              }
              return rt;
            });
            return changed ? updatedRichTexts : prevRichTexts;
          });
        }

        // Also move ONLY pinned comments that were already on top of the image at drag start
        const hasAnyComment = changedImages.some(
          (img) => (attachMap!.get(img.id)?.commentIds.size ?? 0) > 0
        );
        if (hasAnyComment) {
          setComments((prevComments) => {
            let changed = false;
            const updatedComments = prevComments.map((c) => {
              for (const img of changedImages) {
                if (attachMap!.get(img.id)?.commentIds.has(c.id)) {
                  const scaleX = img.next.width / Math.max(1, img.prev.width);
                  const scaleY = img.next.height / Math.max(1, img.prev.height);
                  changed = true;
                  return {
                    ...c,
                    x: img.next.x + (c.x - img.prev.x) * scaleX,
                    y: img.next.y + (c.y - img.prev.y) * scaleY,
                  };
                }
              }
              return c;
            });
            return changed ? updatedComments : prevComments;
          });
        }

        if (didTransformAny) {
          isSyncingAttachedRef.current = true;
          excalidrawAPI.updateScene({
            elements: nextElements as never,
            captureUpdate: CaptureUpdateAction.NEVER,
          });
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
          objectsSnapModeEnabled: true,
        },
        files: (active.scene.files || {}) as never,
      };
    }
    return {
      elements: [],
      appState: {
        viewBackgroundColor: "transparent",
        objectsSnapModeEnabled: true,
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
            customData?: { kairoNote?: string };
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
              // Never open image cropping (neither Kairo's nor Excalidraw's native cropper) on a sticky note pad
              if (el.customData?.kairoNote) {
                e.stopPropagation();
                e.preventDefault();
                break;
              }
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
        api={excalidrawAPI}
        items={richTexts}
        selectedId={selectedRichTextId}
        multiSelectedIds={multiSelectedRichTextIds}
        autoEditId={autoEditRichTextId}
        onAutoEditConsumed={() => setAutoEditRichTextId(null)}
        interactive={activeTool === "select" && presentationIndex === null}
        darkBg={isDarkColor(prefs.backgroundColor)}
        viewport={viewport}
        toolbarAtTop={prefs.toolbarPosition === "top"}
        onSelect={(id) => {
          if (id && excalidrawAPI) {
            const clickedRt = richTextsRef.current.find((rt) => rt.id === id);
            if (clickedRt?.groupId) {
              const gid = clickedRt.groupId;
              const exEls = excalidrawAPI.getSceneElements() as unknown as {
                id: string;
                groupIds?: readonly string[];
                isDeleted?: boolean;
              }[];
              const groupExIds: Record<string, true> = {};
              for (const el of exEls) {
                if (!el.isDeleted && el.groupIds?.includes(gid)) {
                  groupExIds[el.id] = true;
                }
              }
              if (Object.keys(groupExIds).length > 0) {
                const groupRtIds = richTextsRef.current
                  .filter((rt) => rt.groupId === gid)
                  .map((rt) => rt.id);
                setSelectedRichTextId(null);
                setMultiSelectedRichTextIds(groupRtIds);
                excalidrawAPI.updateScene({
                  appState: {
                    selectedElementIds: groupExIds,
                    selectedGroupIds: { [gid]: true },
                  } as never,
                });
                return;
              }
            }
          }
          setMultiSelectedRichTextIds([]);
          multiSelAnchorRef.current = null;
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

      <CardBadges
        t={t}
        api={excalidrawAPI}
        viewport={viewport}
        sceneTick={sceneTick}
        activeCardId={activeCardId}
        onOpenCardDetails={(id) => setActiveCardId((prev) => (prev === id ? null : id))}
      />

      {focusSeedIds.length > 0 && (
        <ConnectionFocusOverlay
          t={t}
          api={excalidrawAPI}
          seedIds={focusSeedIds}
          depth={focusDepth}
          viewport={viewport}
          sceneTick={sceneTick}
          onChangeDepth={setFocusDepth}
          onExit={() => setFocusSeedIds([])}
        />
      )}

      {presentationIndex === null && (
      <ElementToolbar
        t={t}
        api={excalidrawAPI}
        selectedIds={selectedIds}
        toolbarAtTop={prefs.toolbarPosition === "top"}
        viewport={viewport}
        sceneTick={sceneTick}
        onStartCropImage={(id) => setCroppingImageId(id)}
        onOpenCardDetails={(id) => setActiveCardId(id)}
        onFocusConnections={handleToggleFocusConnections}
        onSyncRichTextLayers={syncRichTextLayersForElements}
        focusActive={focusSeedIds.length > 0}
        extraSelectedCount={multiSelectedRichTextIds.length}
        onGroupRichTexts={(newGroupId) => {
          const idSet = new Set(multiSelectedRichTextIdsRef.current);
          if (idSet.size === 0) return;
          setRichTexts((prev) =>
            prev.map((rt) => (idSet.has(rt.id) ? { ...rt, groupId: newGroupId } : rt))
          );
        }}
        onUngroupRichTexts={(oldGroupIds) => {
          const oldSet = new Set(oldGroupIds);
          const idSet = new Set(multiSelectedRichTextIdsRef.current);
          setRichTexts((prev) =>
            prev.map((rt) =>
              (rt.groupId && oldSet.has(rt.groupId)) || idSet.has(rt.id)
                ? { ...rt, groupId: null }
                : rt
            )
          );
        }}
        onAddCommentAt={(sx, sy) => {
          const text = window.prompt(t.comments.placeholder);
          if (text && text.trim()) {
            handleAddComment(sx, sy, text.trim());
          }
        }}
      />
      )}

      {croppingImageId && (
        <ImageCropOverlay
          t={t}
          api={excalidrawAPI}
          imageId={croppingImageId}
          viewport={viewport}
          onClose={() => setCroppingImageId(null)}
        />
      )}

      {capturingBoardIcon && (
        <BoardIconCaptureOverlay
          hint={t.menu.captureHint}
          backgroundColor={prefs.backgroundColor}
          onCapture={(dataUrl) => {
            setBoardIcon(dataUrl);
            setCapturingBoardIcon(false);
          }}
          onCancel={() => setCapturingBoardIcon(false)}
        />
      )}

      <QuickConnectors
        t={t}
        api={excalidrawAPI}
        selectedIds={selectedIds}
        viewport={viewport}
        sceneTick={sceneTick}
        darkBg={isDarkColor(prefs.backgroundColor)}
        enabled={activeTool === "select" && (prefs.showConnectors ?? true)}
        onArrowEditActiveChange={(active) => {
          isEditingArrowViaHandleRef.current = active;
        }}
      />

      {presentationIndex === null && prefs.showObjectDimensions && (() => {
        if (!excalidrawAPI) return null;
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        if (selectedIds.length > 0) {
          const selSet = new Set(selectedIds);
          for (const el of excalidrawAPI.getSceneElements()) {
            if (!el.isDeleted && selSet.has(el.id)) {
              minX = Math.min(minX, el.x);
              minY = Math.min(minY, el.y);
              maxX = Math.max(maxX, el.x + el.width);
              maxY = Math.max(maxY, el.y + el.height);
            }
          }
        } else if (selectedRichTextId) {
          const rt = richTexts.find((r) => r.id === selectedRichTextId);
          if (rt) {
            minX = rt.x;
            minY = rt.y;
            maxX = rt.x + rt.width;
            maxY = rt.y + rt.fontSize * rt.lineHeight;
          }
        }
        if (!Number.isFinite(minX)) return null;
        const w = Math.round(maxX - minX);
        const h = Math.round(maxY - minY);
        const st = excalidrawAPI.getAppState();
        const cx = (st.offsetLeft ?? 0) + ((minX + maxX) / 2 + viewport.scrollX) * viewport.zoom;
        const by = (st.offsetTop ?? 0) + (maxY + viewport.scrollY) * viewport.zoom + 12;
        return (
          <div className="kairo-dim-badge" style={{ left: cx, top: by }}>
            {w} × {h} px
          </div>
        );
      })()}

      {presentationIndex === null && (
      <TopBar
        t={t}
        boardName={boardName}
        onBoardNameChange={setBoardName}
        boardIcon={boardIcon}
        onBoardIconChange={setBoardIcon}
        onStartCaptureIcon={() => setCapturingBoardIcon(true)}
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
        onSetUiTheme={(theme) => updatePref("uiTheme", theme)}
        zoomPercent={Math.round(viewport.zoom * 100)}
        onResetZoom={handleResetZoom}
        onFitToScreen={handleFitToScreen}
        onZoomBy={handleZoomBy}
        minimapOpen={minimapOpen}
        onToggleMinimap={() => setMinimapOpen((v) => !v)}
        snapToGrid={Boolean(prefs.snapToGrid)}
        onToggleSnapToGrid={() => updatePref("snapToGrid", !prefs.snapToGrid)}
        showComments={prefs.showComments ?? true}
        onToggleShowComments={() => updatePref("showComments", !(prefs.showComments ?? true))}
        showObjectDimensions={Boolean(prefs.showObjectDimensions)}
        onToggleShowObjectDimensions={() =>
          updatePref("showObjectDimensions", !prefs.showObjectDimensions)
        }
        showUndoRedo={prefs.showUndoRedo ?? true}
        onToggleShowUndoRedo={() => updatePref("showUndoRedo", !(prefs.showUndoRedo ?? true))}
        showConnectors={prefs.showConnectors ?? true}
        onToggleShowConnectors={() => updatePref("showConnectors", !(prefs.showConnectors ?? true))}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        alignObjects={prefs.alignObjects ?? true}
        onToggleAlignObjects={() => updatePref("alignObjects", !(prefs.alignObjects ?? true))}
        inputMode={prefs.inputMode ?? "auto"}
        onInputModeChange={(mode) => updatePref("inputMode", mode)}
        searchOpen={showSearch}
        onToggleSearch={() => setShowSearch((v) => !v)}
        slidesOpen={showSlidesPanel}
        slidesCount={
          excalidrawAPI
            ? getOrderedSlides(excalidrawAPI.getSceneElements() as unknown as SlideFrameEl[]).length
            : 0
        }
        onToggleSlides={() => setShowSlidesPanel((v) => !v)}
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
      )}

      {presentationIndex === null && showSlidesPanel && (
        <SlidesPanel
          t={t}
          api={excalidrawAPI}
          richTexts={richTexts}
          backgroundColor={prefs.backgroundColor}
          sceneTick={sceneTick}
          activeSlideId={activeSlideId}
          onSelectSlideId={setActiveSlideId}
          onStartPresentation={(idx) => {
            setSelectedRichTextId(null);
            setPresentationIndex(idx);
          }}
          onClose={() => setShowSlidesPanel(false)}
        />
      )}

      {presentationIndex !== null && (
        <PresentationOverlay
          t={t}
          api={excalidrawAPI}
          initialIndex={presentationIndex}
          onExit={() => setPresentationIndex(null)}
        />
      )}

      {presentationIndex === null && minimapOpen && (
        <Minimap api={excalidrawAPI} viewport={viewport} onNavigate={handleMinimapNavigate} />
      )}

      {presentationIndex === null && (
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
        showUndoRedo={prefs.showUndoRedo ?? true}
        onUndo={handleUndo}
        onRedo={handleRedo}
      />
      )}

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

      {((prefs.showComments ?? true) || activeTool === "comment") && (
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
      )}

      {showSearch && (
        <BoardSearchBar
          t={t}
          api={excalidrawAPI}
          richTexts={richTexts}
          comments={comments}
          sceneTick={sceneTick}
          onClose={() => setShowSearch(false)}
          onSelectResult={handleSelectSearchResult}
        />
      )}

      {!activeCardId && (() => {
        void sceneTick;
        const selectedRt = selectedRichTextId
          ? richTexts.find((r) => r.id === selectedRichTextId) ?? null
          : null;
        const sceneEls = excalidrawAPI
          ? (excalidrawAPI.getSceneElements() as unknown as {
              id: string;
              type: string;
              isDeleted?: boolean;
              opacity?: number;
              locked?: boolean;
              customData?: Record<string, unknown>;
            }[])
          : [];
        const selEx = selectedIds.length > 0
          ? sceneEls.filter((el) => !el.isDeleted && selectedIds.includes(el.id))
          : [];
        const primaryEx = selEx[0] ?? null;
        const hasSelection = Boolean(selectedRt || primaryEx);
        const opacity = selectedRt
          ? selectedRt.opacity ?? 100
          : primaryEx?.opacity ?? 100;
        const selectionLabel = selectedRt
          ? t.tools.text.name
          : selEx.length > 1
            ? `${selEx.length} ${t.boardsDrawer.elementsCount}`
            : primaryEx?.type === "image"
              ? t.inspector.kindImage
              : primaryEx && isInvestigationCard(primaryEx)
                ? t.inspector.kindCard
                : t.inspector.kindElement;
        const layerBadge = selectedRt
          ? selectedRt.layer === "front"
            ? t.inspector.layerFront
            : t.inspector.layerBack
          : undefined;

        return (
          <QuickInspector
            t={t}
            hasSelection={hasSelection}
            selectionLabel={selectionLabel}
            opacity={opacity}
            isLocked={Boolean(primaryEx?.locked)}
            canLock={Boolean(primaryEx && !selectedRt)}
            layerBadge={layerBadge}
            onOpacityChange={handleInspectorOpacity}
            onLayerOrder={handleInspectorLayerOrder}
            onDuplicate={handleInspectorDuplicate}
            onToggleLock={handleInspectorToggleLock}
            onDelete={handleInspectorDelete}
          />
        );
      })()}

      {activeCardId && (
        <CardDetailsDrawer
          t={t}
          api={excalidrawAPI}
          cardId={activeCardId}
          sceneTick={sceneTick}
          isFocusActive={focusSeedIds.length === 1 && focusSeedIds[0] === activeCardId}
          onClose={() => setActiveCardId(null)}
          onNavigateToElement={handleNavigateToElement}
          onFocusConnections={handleToggleFocusConnections}
        />
      )}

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
          onRenameBoard={handleRenameBoardById}
          onDuplicateBoard={handleDuplicateBoard}
          onToggleFavorite={handleToggleFavoriteBoard}
          onDeleteBoard={handleDeleteBoard}
          onOpenTemplates={() => {
            setShowBoardsDrawer(false);
            setShowTemplates(true);
          }}
          onImportBoard={() => {
            setShowBoardsDrawer(false);
            fileInputRef.current?.click();
          }}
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

      {sceneAngleHud && (
        <div
          className={`kairo-angle-badge ${isCardinalAngle(sceneAngleHud.deg) ? "is-straight" : ""}`}
          style={{ left: sceneAngleHud.x, top: sceneAngleHud.y }}
        >
          <span>{sceneAngleHud.deg}°</span>
        </div>
      )}

      {toast && <div className="kairo-toast">{toast}</div>}
    </div>
  );
};

export default App;
