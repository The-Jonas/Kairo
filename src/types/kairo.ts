export type Language = "pt-BR" | "en";

export type GridStyle = "none" | "lines" | "dots";

export type ToolbarPosition = "left" | "right" | "top" | "bottom";

export type KairoTool =
  | "select"
  | "insert"
  | "templates"
  | "sticky"
  | "text"
  | "shapes"
  | "draw"
  | "frame"
  | "stickers"
  | "comment";

export type DrawPreset = "pencil" | "pen" | "crayon" | "highlighter" | "eraser";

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

export interface KairoBoardFile {
  format: "kairo";
  version: 1;
  name: string;
  updatedAt: string;
  gridStyle: GridStyle;
  backgroundColor: string;
  comments: KairoComment[];
  scene: {
    elements: readonly unknown[];
    appState?: Record<string, unknown>;
    files?: Record<string, unknown>;
  };
}

export interface KairoPreferences {
  language: Language;
  toolbarPosition: ToolbarPosition;
  gridStyle: GridStyle;
  backgroundColor: string;
  showToolDescriptions: boolean;
}
