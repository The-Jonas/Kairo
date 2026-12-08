import { exportToCanvas, exportToBlob } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { jsPDF } from "jspdf";
import type {
  KairoBoardFile,
  KairoComment,
  KairoPreferences,
  GridStyle,
} from "../types/kairo";

const PREFS_KEY = "kairo_preferences_v1";
const AUTOSAVE_KEY = "kairo_autosave_v1";

export const DEFAULT_PREFERENCES: KairoPreferences = {
  language: "pt-BR",
  toolbarPosition: "left",
  gridStyle: "dots",
  backgroundColor: "#f8fafc",
  showToolDescriptions: true,
};

export function loadPreferences(): KairoPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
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

export function buildKairoFile(params: {
  name: string;
  gridStyle: GridStyle;
  backgroundColor: string;
  comments: KairoComment[];
  api: ExcalidrawImperativeAPI;
}): KairoBoardFile {
  const { name, gridStyle, backgroundColor, comments, api } = params;
  const appState = api.getAppState();
  return {
    format: "kairo",
    version: 1,
    name,
    updatedAt: new Date().toISOString(),
    gridStyle,
    backgroundColor,
    comments,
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
    updatedAt: parsed.updatedAt || new Date().toISOString(),
    gridStyle: parsed.gridStyle || "dots",
    backgroundColor: parsed.backgroundColor || "#f8fafc",
    comments: Array.isArray(parsed.comments) ? parsed.comments : [],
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
