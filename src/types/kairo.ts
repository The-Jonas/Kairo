export type Language = "pt-BR" | "en";

export type GridStyle = "none" | "lines" | "dots";

export type ToolbarPosition = "left" | "right" | "top" | "bottom";

export type UiTheme = "light" | "dark";

export type KairoTool =
  | "select"
  | "hand"
  | "insert"
  | "templates"
  | "sticky"
  | "text"
  | "shapes"
  | "draw"
  | "frame"
  | "stickers"
  | "comment";

export type DrawPreset =
  | "pen"
  | "highlighter"
  | "smart"
  | "eraser"
  | "precisionEraser"
  | "strokeEraser"
  | "lasso";

export interface DrawSlot {
  color: string;
  width: number;
}

export interface DrawSlotsConfig {
  pen: [DrawSlot, DrawSlot, DrawSlot];
  highlighter: [DrawSlot, DrawSlot, DrawSlot];
  smart: [DrawSlot, DrawSlot, DrawSlot];
  // shared by the precision and pen erasers; width = eraser diameter in px, color = cursor/trail color
  eraser: [DrawSlot, DrawSlot, DrawSlot];
}

export type DrawSlotKind = "pen" | "highlighter" | "smart" | "eraser";

export type ShapeSubtool =
  | "rectangle"
  | "ellipse"
  | "diamond"
  | "arrow"
  | "line";

export interface KairoComment {
  id: string;
  /** Scene-space coordinates */
  x: number;
  y: number;
  text: string;
  author: string;
  createdAt: string;
  resolved: boolean;
}

export interface KairoRichText {
  id: string;
  x: number;
  y: number;
  width: number;
  /** When true (default for new Miro-style text), width adapts automatically to the typed text. */
  autoWidth?: boolean;
  /** Rotation in degrees (0..359) around the center of the text box. */
  rotation?: number;
  /** Layer relative to Excalidraw canvas elements: "front" (above images) or "back" (behind images). */
  layer?: "front" | "back";
  html: string;
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  textAlign: "left" | "center" | "right";
  color: string;
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  opacity: number;
  /** Optional group ID shared with Excalidraw elements so mixed selections stay grouped together */
  groupId?: string | null;
}

export interface KairoBoardFile {
  format: "kairo";
  version: 1;
  name: string;
  /** Optional board icon: an emoji string (e.g. "🎮") or a cropped image data URL */
  icon?: string;
  updatedAt: string;
  gridStyle: GridStyle;
  backgroundColor: string;
  comments: KairoComment[];
  richTexts?: KairoRichText[];
  scene: {
    elements: readonly unknown[];
    appState?: Record<string, unknown>;
    files?: Record<string, unknown>;
  };
}

export interface KairoBoardRecord extends KairoBoardFile {
  id: string;
  favorite: boolean;
}

export interface KairoHistoryEntry {
  id: string;
  boardId: string;
  label: string;
  createdAt: string;
  elementCount: number;
  backgroundColor: string;
  gridStyle: GridStyle;
  comments: KairoComment[];
  richTexts?: KairoRichText[];
  scene: KairoBoardFile["scene"];
}

export interface KairoCustomTemplate {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  backgroundColor: string;
  gridStyle: GridStyle;
  elementCount: number;
  richTexts: KairoRichText[];
  scene: KairoBoardFile["scene"];
}

export type InputNavigationMode = "auto" | "mouse" | "trackpad";

export interface KairoPreferences {
  language: Language;
  toolbarPosition: ToolbarPosition;
  toolbarScale: number;
  gridStyle: GridStyle;
  gridSize: number;
  backgroundColor: string;
  showToolDescriptions: boolean;
  uiTheme: UiTheme;
  drawSlots: DrawSlotsConfig;
  snapToGrid?: boolean;
  showComments?: boolean;
  showObjectDimensions?: boolean;
  showUndoRedo?: boolean;
  showConnectors?: boolean;
  alignObjects?: boolean;
  inputMode?: InputNavigationMode;
}
