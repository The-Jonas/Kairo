import { exportToCanvas, exportToBlob } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { jsPDF } from "jspdf";
import { idbGet, idbSet } from "./idb";
import type {
  DrawSlotsConfig,
  KairoBoardFile,
  KairoBoardRecord,
  KairoComment,
  KairoCustomTemplate,
  KairoHistoryEntry,
  KairoPreferences,
  KairoRichText,
  GridStyle,
} from "../types/kairo";

const PREFS_KEY = "kairo_preferences_v1";
const AUTOSAVE_KEY = "kairo_autosave_v1";
const BOARDS_KEY = "kairo_boards_v1";
const ACTIVE_BOARD_KEY = "kairo_active_board_v1";
const HISTORY_KEY = "kairo_history_v1";
const CUSTOM_TEMPLATES_KEY = "kairo_custom_templates_v1";

export const DEFAULT_DRAW_SLOTS: DrawSlotsConfig = {
  pen: [
    { color: "#0f172a", width: 2 },
    { color: "#ef4444", width: 4 },
    { color: "#6366f1", width: 8 },
  ],
  highlighter: [
    { color: "#fde047", width: 14 },
    { color: "#fda4af", width: 14 },
    { color: "#86efac", width: 14 },
  ],
  smart: [
    { color: "#3b82f6", width: 2 },
    { color: "#ef4444", width: 3 },
    { color: "#16a34a", width: 4 },
  ],
  eraser: [
    { color: "#94a3b8", width: 2 },
    { color: "#94a3b8", width: 8 },
    { color: "#94a3b8", width: 18 },
  ],
};

export const DEFAULT_PREFERENCES: KairoPreferences = {
  language: "pt-BR",
  toolbarPosition: "left",
  toolbarScale: 1,
  gridStyle: "dots",
  gridSize: 28,
  backgroundColor: "#f8fafc",
  showToolDescriptions: true,
  uiTheme: "light",
  drawSlots: DEFAULT_DRAW_SLOTS,
  snapToGrid: false,
  showComments: true,
  showObjectDimensions: false,
  showUndoRedo: true,
  showConnectors: true,
  alignObjects: true,
  inputMode: "auto",
};

export function loadPreferences(): KairoPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      drawSlots: {
        pen: parsed?.drawSlots?.pen || DEFAULT_DRAW_SLOTS.pen,
        highlighter: parsed?.drawSlots?.highlighter || DEFAULT_DRAW_SLOTS.highlighter,
        smart: parsed?.drawSlots?.smart || DEFAULT_DRAW_SLOTS.smart,
        eraser: parsed?.drawSlots?.eraser || DEFAULT_DRAW_SLOTS.eraser,
      },
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: KairoPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAutosavedBoard(): KairoBoardFile | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as KairoBoardFile;
    if (parsed && parsed.format === "kairo" && parsed.scene) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAutosavedBoard(board: KairoBoardFile): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(board));
  } catch {
    // Ignore storage quota errors (e.g., very large embedded images)
  }
}

export function createBoardRecord(params: {
  name: string;
  gridStyle: GridStyle;
  backgroundColor: string;
  board?: KairoBoardFile;
}): KairoBoardRecord {
  const { name, gridStyle, backgroundColor, board } = params;
  return {
    id: `board-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    favorite: false,
    format: "kairo",
    version: 1,
    name: board?.name || name,
    ...(board?.icon ? { icon: board.icon } : {}),
    updatedAt: board?.updatedAt || new Date().toISOString(),
    gridStyle: board?.gridStyle || gridStyle,
    backgroundColor: board?.backgroundColor || backgroundColor,
    comments: board?.comments || [],
    richTexts: board?.richTexts || [],
    scene: board?.scene || {
      elements: [],
      appState: { viewBackgroundColor: backgroundColor },
      files: {},
    },
  };
}

export function loadAllBoards(defaultName: string): KairoBoardRecord[] {
  try {
    const raw = localStorage.getItem(BOARDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as KairoBoardRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback below
  }

  // Migrate legacy single autosaved board if present
  const legacy = loadAutosavedBoard();
  if (legacy) {
    const migrated = createBoardRecord({
      name: legacy.name || defaultName,
      gridStyle: legacy.gridStyle || DEFAULT_PREFERENCES.gridStyle,
      backgroundColor: legacy.backgroundColor || DEFAULT_PREFERENCES.backgroundColor,
      board: legacy,
    });
    saveAllBoards([migrated]);
    setActiveBoardId(migrated.id);
    return [migrated];
  }

  const initial = createBoardRecord({
    name: defaultName,
    gridStyle: DEFAULT_PREFERENCES.gridStyle,
    backgroundColor: DEFAULT_PREFERENCES.backgroundColor,
  });
  saveAllBoards([initial]);
  setActiveBoardId(initial.id);
  return [initial];
}

export function saveAllBoards(boards: KairoBoardRecord[]): void {
  // Primary persistence in IndexedDB (handles large images & many boards reliably)
  void idbSet(BOARDS_KEY, boards);
  try {
    // Best-effort lightweight mirror in localStorage when within quota
    localStorage.setItem(BOARDS_KEY, JSON.stringify(boards));
  } catch {
    // Expected when boards contain large images — remove stale full copy and store a
    // lightweight no-files mirror so localStorage never holds an outdated version of the board.
    try {
      const light = boards.map((b) => ({
        ...b,
        scene: b.scene ? { ...b.scene, files: {} } : b.scene,
      }));
      localStorage.setItem(BOARDS_KEY, JSON.stringify(light));
    } catch {
      try {
        localStorage.removeItem(BOARDS_KEY);
      } catch {
        // Ignore
      }
    }
  }
}

export async function loadAllBoardsAsync(defaultName: string): Promise<KairoBoardRecord[]> {
  const fromIdb = await idbGet<KairoBoardRecord[]>(BOARDS_KEY);
  if (Array.isArray(fromIdb) && fromIdb.length > 0) {
    return fromIdb;
  }
  // Migrate seamlessly from localStorage if present
  const fallback = loadAllBoards(defaultName);
  await idbSet(BOARDS_KEY, fallback);
  return fallback;
}

export function getActiveBoardId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_BOARD_KEY);
  } catch {
    return null;
  }
}

export function setActiveBoardId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_BOARD_KEY, id);
  } catch {
    // Ignore
  }
}

export function loadBoardHistory(boardId: string): KairoHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as Record<string, KairoHistoryEntry[]>;
    return Array.isArray(all[boardId]) ? all[boardId] : [];
  } catch {
    return [];
  }
}

export async function loadBoardHistoryAsync(boardId: string): Promise<KairoHistoryEntry[]> {
  const allIdb = await idbGet<Record<string, KairoHistoryEntry[]>>(HISTORY_KEY);
  if (allIdb && Array.isArray(allIdb[boardId])) {
    return allIdb[boardId];
  }
  const legacy = loadBoardHistory(boardId);
  if (legacy.length > 0) {
    const nextAll = { ...(allIdb || {}), [boardId]: legacy };
    await idbSet(HISTORY_KEY, nextAll);
  }
  return legacy;
}

export async function pushBoardHistoryAsync(
  entry: KairoHistoryEntry
): Promise<KairoHistoryEntry[]> {
  const allIdb = (await idbGet<Record<string, KairoHistoryEntry[]>>(HISTORY_KEY)) || {};
  const list = Array.isArray(allIdb[entry.boardId]) ? allIdb[entry.boardId] : [];
  const next = [entry, ...list].slice(0, 25);
  allIdb[entry.boardId] = next;
  await idbSet(HISTORY_KEY, allIdb);
  return next;
}

export function pushBoardHistory(entry: KairoHistoryEntry): KairoHistoryEntry[] {
  void pushBoardHistoryAsync(entry);
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const all: Record<string, KairoHistoryEntry[]> = raw ? JSON.parse(raw) : {};
    const list = Array.isArray(all[entry.boardId]) ? all[entry.boardId] : [];
    const next = [entry, ...list].slice(0, 20);
    all[entry.boardId] = next;
    localStorage.setItem(HISTORY_KEY, JSON.stringify(all));
    return next;
  } catch {
    return [entry];
  }
}

export async function loadCustomTemplatesAsync(): Promise<KairoCustomTemplate[]> {
  const list = await idbGet<KairoCustomTemplate[]>(CUSTOM_TEMPLATES_KEY);
  return Array.isArray(list) ? list : [];
}

export async function saveCustomTemplateAsync(
  template: KairoCustomTemplate
): Promise<KairoCustomTemplate[]> {
  const existing = await loadCustomTemplatesAsync();
  const next = [template, ...existing];
  await idbSet(CUSTOM_TEMPLATES_KEY, next);
  return next;
}

export async function deleteCustomTemplateAsync(
  id: string
): Promise<KairoCustomTemplate[]> {
  const existing = await loadCustomTemplatesAsync();
  const next = existing.filter((t) => t.id !== id);
  await idbSet(CUSTOM_TEMPLATES_KEY, next);
  return next;
}

export function buildKairoFile(params: {
  name: string;
  icon?: string;
  gridStyle: GridStyle;
  backgroundColor: string;
  comments: KairoComment[];
  richTexts?: KairoRichText[];
  api: ExcalidrawImperativeAPI;
}): KairoBoardFile {
  const { name, icon, gridStyle, backgroundColor, comments, richTexts = [], api } = params;
  const appState = api.getAppState();
  return {
    format: "kairo",
    version: 1,
    name,
    ...(icon ? { icon } : {}),
    updatedAt: new Date().toISOString(),
    gridStyle,
    backgroundColor,
    comments,
    richTexts,
    scene: {
      elements: api.getSceneElements(),
      appState: {
        viewBackgroundColor: backgroundColor,
        scrollX: appState.scrollX,
        scrollY: appState.scrollY,
        zoom: appState.zoom,
      },
      files: api.getFiles(),
    },
  };
}

export function downloadKairoFile(board: KairoBoardFile): void {
  const safeName = (board.name || "kairo-board")
    .trim()
    .replace(/[^a-zA-Z0-9-_ ]/g, "")
    .replace(/\s+/g, "-")
    .toLowerCase();
  const blob = new Blob([JSON.stringify(board, null, 2)], {
    type: "application/json",
  });
  triggerDownload(blob, `${safeName || "kairo-board"}.kairo`);
}

export async function readKairoFile(file: File): Promise<KairoBoardFile> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<KairoBoardFile>;
  if (parsed.format !== "kairo" || !parsed.scene || !Array.isArray(parsed.scene.elements)) {
    throw new Error("Invalid .kairo file");
  }
  return {
    format: "kairo",
    version: 1,
    name: parsed.name || file.name.replace(/\.kairo$/i, ""),
    ...(typeof parsed.icon === "string" && parsed.icon ? { icon: parsed.icon } : {}),
    updatedAt: parsed.updatedAt || new Date().toISOString(),
    gridStyle: parsed.gridStyle || "dots",
    backgroundColor: parsed.backgroundColor || "#f8fafc",
    comments: Array.isArray(parsed.comments) ? parsed.comments : [],
    richTexts: Array.isArray(parsed.richTexts) ? parsed.richTexts : [],
    scene: parsed.scene,
  };
}

export async function exportBoardToPng(
  api: ExcalidrawImperativeAPI,
  boardName: string,
  backgroundColor: string
): Promise<void> {
  const elements = api.getSceneElements();
  const blob = await exportToBlob({
    elements,
    appState: {
      ...api.getAppState(),
      exportWithDarkMode: false,
      viewBackgroundColor: backgroundColor,
    },
    files: api.getFiles(),
    mimeType: "image/png",
  });
  const safeName = sanitizeFileName(boardName);
  triggerDownload(blob, `${safeName}.png`);
}

export async function exportBoardToPdf(
  api: ExcalidrawImperativeAPI,
  boardName: string,
  backgroundColor: string
): Promise<void> {
  const elements = api.getSceneElements();
  const canvas = await exportToCanvas({
    elements,
    appState: {
      ...api.getAppState(),
      exportWithDarkMode: false,
      viewBackgroundColor: backgroundColor,
    },
    files: api.getFiles(),
    maxWidthOrHeight: 2400,
  });

  const imgData = canvas.toDataURL("image/png");
  const orientation = canvas.width >= canvas.height ? "landscape" : "portrait";
  const pdf = new jsPDF({
    orientation,
    unit: "px",
    format: [Math.max(canvas.width, 400), Math.max(canvas.height, 400)],
  });

  pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
  const safeName = sanitizeFileName(boardName);
  pdf.save(`${safeName}.pdf`);
}

function sanitizeFileName(name: string): string {
  const cleaned = (name || "kairo-board")
    .trim()
    .replace(/[^a-zA-Z0-9-_ ]/g, "")
    .replace(/\s+/g, "-")
    .toLowerCase();
  return cleaned || "kairo-board";
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
