import React, { useEffect, useRef, useState } from "react";
import { CaptureUpdateAction, convertToExcalidrawElements, FONT_FAMILY } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Ban,
  Bold,
  CaseSensitive,
  Check,
  CheckSquare,
  Circle,
  Copy,
  Crop,
  Diamond,
  Download,
  FlipHorizontal2,
  Group,
  Highlighter,
  ImageUp,
  Info,
  Link2,
  List,
  ListOrdered,
  Lock,
  Maximize2,
  MessageSquare,
  MoveVertical,
  MoreVertical,
  RefreshCw,
  Square,
  Trash2,
  Type,
  Ungroup,
  Unlock,
} from "lucide-react";
import type { TranslationDictionary } from "../i18n/translations";

interface ElementToolbarProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  selectedIds: string[];
  toolbarAtTop: boolean;
  sceneTick: number;
  onStartCropImage?: (imageId: string) => void;
  onAddCommentAt?: (sceneX: number, sceneY: number) => void;
}

type AnyElement = {
  id: string;
  type: string;
  isDeleted?: boolean;
  strokeColor?: string;
  backgroundColor?: string;
  fillStyle?: string;
  strokeWidth?: number;
  strokeStyle?: "solid" | "dashed" | "dotted";
  opacity?: number;
  fontSize?: number;
  fontFamily?: number;
  lineHeight?: number;
  text?: string;
  originalText?: string;
  link?: string | null;
  textAlign?: "left" | "center" | "right";
  verticalAlign?: "top" | "middle" | "bottom";
  containerId?: string | null;
  boundElements?: readonly { id: string; type: string }[] | null;
  groupIds?: readonly string[];
  locked?: boolean;
  startArrowhead?: string | null;
  endArrowhead?: string | null;
  roundness?: { type: number; value?: number } | null;
  elbowed?: boolean;
  points?: readonly [number, number][];
  fileId?: string;
  scale?: [number, number];
  x: number;
  y: number;
  width: number;
  height: number;
  version: number;
  versionNonce: number;
  updated?: number;
};

const TEXT_AND_STROKE_COLORS = [
  // Row 1: Yellows, gold, white, peach
  "#fef08a",
  "#facc15",
  "#a16207",
  "#ffffff",
  "#fed7aa",
  // Row 2: Oranges, brown, light gray, pinks/corals
  "#fb923c",
  "#9a3412",
  "#e2e8f0",
  "#fecaca",
  "#f87171",
  // Row 3: Deep red, gray, greens
  "#b91c1c",
  "#94a3b8",
  "#a7f3d0",
  "#22c55e",
  "#15803d",
  // Row 4: Slate, blues, near-black
  "#475569",
  "#bfdbfe",
  "#60a5fa",
  "#2563eb",
  "#0f172a",
  // Row 5: Purples, pink, cyan
  "#ddd6fe",
  "#818cf8",
  "#6d28d9",
  "#f472b6",
  "#06b6d4",
];

const FILL_COLORS = [
  "#ffffff",
  "#fef08a",
  "#facc15",
  "#fed7aa",
  "#fecaca",
  "#fbcfe8",
  "#ddd6fe",
  "#bfdbfe",
  "#a7f3d0",
  "#e2e8f0",
  "#fb923c",
  "#f87171",
  "#a855f7",
  "#60a5fa",
  "#22c55e",
  "#94a3b8",
  "#475569",
  "#1e293b",
  "#0f172a",
];

const isLightHex = (hex: string): boolean => {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
};

const ArrowheadIcon: React.FC<{
  value: string | null;
  side: "start" | "end";
  size?: "sm" | "lg";
}> = ({ value, side, size = "sm" }) => {
  const flip = side === "start";
  const w = size === "lg" ? 44 : 28;
  const h = size === "lg" ? 22 : 16;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 44 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      {value === null && <line x1="6" y1="10" x2="38" y2="10" />}
      {value === "arrow" && (
        <>
          <line x1="6" y1="10" x2="36" y2="10" />
          <polyline points="27,4 36,10 27,16" />
        </>
      )}
      {value === "triangle" && (
        <>
          <line x1="6" y1="10" x2="26" y2="10" />
          <polygon points="26,4 37,10 26,16" fill="currentColor" />
        </>
      )}
      {value === "triangle_outline" && (
        <>
          <line x1="6" y1="10" x2="26" y2="10" />
          <polygon points="26,4 37,10 26,16" fill="none" />
        </>
      )}
      {(value === "circle" || value === "dot") && (
        <>
          <line x1="6" y1="10" x2="28" y2="10" />
          <circle cx="33" cy="10" r="4.5" fill="currentColor" />
        </>
      )}
      {value === "circle_outline" && (
        <>
          <line x1="6" y1="10" x2="28" y2="10" />
          <circle cx="33" cy="10" r="4.5" fill="none" />
        </>
      )}
      {value === "diamond" && (
        <>
          <line x1="6" y1="10" x2="24" y2="10" />
          <polygon points="24,10 31,4.5 38,10 31,15.5" fill="currentColor" />
        </>
      )}
      {value === "diamond_outline" && (
        <>
          <line x1="6" y1="10" x2="24" y2="10" />
          <polygon points="24,10 31,4.5 38,10 31,15.5" fill="none" />
        </>
      )}
      {value === "bar" && (
        <>
          <line x1="6" y1="10" x2="38" y2="10" />
          <line x1="30" y1="4" x2="30" y2="16" />
        </>
      )}
      {value === "crowfoot_many" && (
        <>
          <line x1="6" y1="10" x2="37" y2="10" />
          <polyline points="37,4.5 27,10 37,15.5" />
        </>
      )}
      {value === "crowfoot_one_or_many" && (
        <>
          <line x1="6" y1="10" x2="37" y2="10" />
          <line x1="25" y1="4.5" x2="25" y2="15.5" />
          <polyline points="37,4.5 28,10 37,15.5" />
        </>
      )}
      {value === "crowfoot_one" && (
        <>
          <line x1="6" y1="10" x2="38" y2="10" />
          <line x1="28" y1="4.5" x2="28" y2="15.5" />
          <line x1="33" y1="4.5" x2="33" y2="15.5" />
        </>
      )}
    </svg>
  );
};

const StrokeStyleIcon: React.FC<{ styleType: "solid" | "dashed" | "dotted" }> = ({
  styleType,
}) => (
  <svg
    width="36"
    height="12"
    viewBox="0 0 38 12"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
  >
    {styleType === "solid" && <line x1="3" y1="6" x2="35" y2="6" />}
    {styleType === "dashed" && (
      <line x1="3" y1="6" x2="35" y2="6" strokeDasharray="6.5 5" />
    )}
    {styleType === "dotted" && (
      <line x1="3" y1="6" x2="35" y2="6" strokeDasharray="1.5 5.5" />
    )}
  </svg>
);

export const ElementToolbar: React.FC<ElementToolbarProps> = ({
  t,
  api,
  selectedIds,
  toolbarAtTop,
  sceneTick,
  onStartCropImage,
  onAddCommentAt,
}) => {
  const [openPopover, setOpenPopover] = useState<
    | "convert"
    | "arrowStart"
    | "arrowEnd"
    | "lineType"
    | "textColor"
    | "textAlign"
    | "textLists"
    | "textLineHeight"
    | "textHighlight"
    | "textBorder"
    | "strokeColor"
    | "fillColor"
    | "imageInfo"
    | "more"
    | null
  >(null);
  const barRef = useRef<HTMLDivElement>(null);
  const replaceImgInputRef = useRef<HTMLInputElement>(null);
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        // Keep the ⋮ ("more") panel open while moving/interacting with the selected element
        setOpenPopover((prev) => (prev === "more" ? "more" : null));
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPopover(null);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, []);

  // Close popovers if selection changes
  useEffect(() => {
    setOpenPopover(null);
  }, [selectedIds.join(",")]);

  if (!api || selectedIds.length === 0) return null;

  // Read live elements (sceneTick ensures freshness after updates)
  void sceneTick;
  const allElements = api.getSceneElements() as unknown as AnyElement[];
  const selectedSet = new Set(selectedIds);
  const selectedElements = allElements.filter(
    (el) => !el.isDeleted && selectedSet.has(el.id)
  );

  if (selectedElements.length === 0) return null;

  const textElements = allElements.filter(
    (el) =>
      !el.isDeleted &&
      el.type === "text" &&
      (selectedSet.has(el.id) || (el.containerId && selectedSet.has(el.containerId)))
  );

  const shapeElements = selectedElements.filter((el) =>
    ["rectangle", "ellipse", "diamond", "arrow", "line", "freedraw"].includes(el.type)
  );

  const fillableElements = selectedElements.filter((el) =>
    ["rectangle", "ellipse", "diamond"].includes(el.type)
  );

  const arrowElements = selectedElements.filter(
    (el) => el.type === "arrow" || el.type === "line"
  );

  const imageElements = selectedElements.filter((el) => el.type === "image");

  const primaryText = textElements[0];
  const primaryShape = shapeElements[0];
  const primaryFillable = fillableElements[0];
  const primaryArrow = arrowElements[0];
  const primaryImage = imageElements[0];
  const primaryAny = selectedElements[0];
  const isArrowOnly = Boolean(primaryArrow && !primaryFillable);

  const updateTargetElements = (
    targetIds: Set<string>,
    updater: (el: AnyElement) => AnyElement,
    appStatePatch?: Record<string, unknown>
  ) => {
    const current = api.getSceneElements() as unknown as AnyElement[];
    const next = current.map((el) => {
      if (!targetIds.has(el.id)) return el;
      const updated = updater(el);
      return {
        ...updated,
        version: (el.version || 0) + 1,
        versionNonce: Math.floor(Math.random() * 2_000_000_000),
        updated: Date.now(),
      };
    });
    api.updateScene({
      elements: next as never,
      ...(appStatePatch ? { appState: appStatePatch as never } : {}),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  const textIdSet = new Set(textElements.map((e) => e.id));
  const shapeIdSet = new Set(shapeElements.map((e) => e.id));
  const fillableIdSet = new Set(fillableElements.map((e) => e.id));
  const arrowIdSet = new Set(arrowElements.map((e) => e.id));

  // 2-column Miro-style order (6 rows × 2 cols):
  // Left col: None, Arrow, Triangle, Triangle outline, Diamond, Diamond outline
  // Right col: Circle, Circle outline, Bar, Many, One or many, One (double bar)
  const arrowheadOptions: { value: string | null; label: string }[] = [
    { value: null, label: t.elementBar.arrowheadNone },
    { value: "circle", label: t.elementBar.arrowheadDot },
    { value: "arrow", label: t.elementBar.arrowheadArrow },
    { value: "circle_outline", label: t.elementBar.arrowheadCircleOutline },
    { value: "triangle", label: t.elementBar.arrowheadTriangle },
    { value: "bar", label: t.elementBar.arrowheadBar },
    { value: "triangle_outline", label: t.elementBar.arrowheadTriangleOutline },
    { value: "crowfoot_many", label: t.elementBar.arrowheadCrowfoot },
    { value: "diamond", label: t.elementBar.arrowheadDiamond },
    { value: "crowfoot_one_or_many", label: t.elementBar.arrowheadCrowfootOneOrMany },
    { value: "diamond_outline", label: t.elementBar.arrowheadDiamondOutline },
    { value: "crowfoot_one", label: t.elementBar.arrowheadCrowfootOne },
  ];

  const handleSetArrowhead = (end: "start" | "end", value: string | null) => {
    updateTargetElements(arrowIdSet, (el) => ({
      ...el,
      type: "arrow",
      ...(end === "start" ? { startArrowhead: value } : { endArrowhead: value }),
    }));
    setOpenPopover(null);
  };

  const handleSwapArrowheads = () => {
    updateTargetElements(arrowIdSet, (el) => ({
      ...el,
      type: "arrow",
      startArrowhead: el.endArrowhead ?? null,
      endArrowhead: el.startArrowhead ?? null,
    }));
  };

  const handleLineCurveType = (mode: "straight" | "elbow" | "curved") => {
    updateTargetElements(arrowIdSet, (el) => {
      const pts = el.points || [
        [0, 0],
        [el.width, el.height],
      ];
      const first = pts[0];
      const last = pts[pts.length - 1];
      const dx = last[0] - first[0];
      const dy = last[1] - first[1];

      if (mode === "straight") {
        return {
          ...el,
          points: [
            [first[0], first[1]],
            [last[0], last[1]],
          ],
          width: Math.max(1, Math.abs(dx)),
          height: Math.max(1, Math.abs(dy)),
          roundness: null,
          elbowed: false,
        };
      }
      if (mode === "elbow") {
        const midX = (first[0] + last[0]) / 2;
        const midY = (first[1] + last[1]) / 2;
        const elbowPts: [number, number][] =
          Math.abs(dx) >= Math.abs(dy)
            ? [
                [first[0], first[1]],
                [midX, first[1]],
                [midX, last[1]],
                [last[0], last[1]],
              ]
            : [
                [first[0], first[1]],
                [first[0], midY],
                [last[0], midY],
                [last[0], last[1]],
              ];
        return {
          ...el,
          points: elbowPts,
          roundness: { type: 2 },
          elbowed: true,
        };
      }
      // curved
      const perpX = -dy * 0.14;
      const perpY = dx * 0.14;
      const curvedPts: [number, number][] =
        pts.length <= 2 || el.elbowed
          ? [
              [first[0], first[1]],
              [(first[0] + last[0]) / 2 + perpX, (first[1] + last[1]) / 2 + perpY],
              [last[0], last[1]],
            ]
          : pts.map((p) => [p[0], p[1]]);
      return {
        ...el,
        points: curvedPts,
        roundness: { type: 2 },
        elbowed: false,
      };
    });
  };

  const handleAddArrowLabel = () => {
    if (!primaryArrow) return;
    const existing = api.getSceneElements() as unknown as AnyElement[];

    // If this arrow already has bound text, open it directly for editing
    const existingBoundText = existing.find(
      (el) =>
        !el.isDeleted &&
        el.type === "text" &&
        el.containerId === primaryArrow.id
    );
    if (existingBoundText) {
      api.updateScene({
        appState: {
          selectedElementIds: { [primaryArrow.id]: true },
        },
      });
      return;
    }

    const pts = primaryArrow.points || [
      [0, 0],
      [primaryArrow.width, primaryArrow.height],
    ];
    const midPt = pts[Math.floor(pts.length / 2)] || [
      primaryArrow.width / 2,
      primaryArrow.height / 2,
    ];
    const tx = primaryArrow.x + midPt[0];
    const ty = primaryArrow.y + midPt[1];

    const created = convertToExcalidrawElements([
      {
        type: "text",
        x: tx,
        y: ty,
        text: t.tools.text.name,
        fontSize: 18,
        fontFamily: FONT_FAMILY.Nunito,
        textAlign: "center",
        verticalAlign: "middle",
        strokeColor: primaryArrow.strokeColor || "#0f172a",
      } as never,
    ]);
    const rawText = created[0] as unknown as (AnyElement & Record<string, unknown>) | undefined;
    if (!rawText) return;

    const boundText: AnyElement & Record<string, unknown> = {
      ...rawText,
      x: tx - (rawText.width || 60) / 2,
      y: ty - (rawText.height || 24) / 2,
      containerId: primaryArrow.id,
      textAlign: "center",
      verticalAlign: "middle",
      autoResize: true,
      version: (rawText.version || 0) + 1,
      versionNonce: Math.floor(Math.random() * 2_000_000_000),
      updated: Date.now(),
    };

    const updatedExisting = existing.map((el) => {
      if (el.id !== primaryArrow.id) return el;
      const prevBound = Array.isArray(el.boundElements)
        ? el.boundElements.filter((b) => b.type !== "text")
        : [];
      return {
        ...el,
        type: "arrow",
        boundElements: [...prevBound, { id: boundText.id, type: "text" }],
        version: (el.version || 0) + 1,
        versionNonce: Math.floor(Math.random() * 2_000_000_000),
        updated: Date.now(),
      };
    });

    api.updateScene({
      elements: [...updatedExisting, boundText] as never,
      appState: {
        selectedElementIds: { [primaryArrow.id]: true },
      },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  const fontOptions = [
    { value: FONT_FAMILY.Nunito, label: t.elementBar.fonts.sans },
    { value: FONT_FAMILY.Excalifont, label: t.elementBar.fonts.hand },
    { value: FONT_FAMILY["Lilita One"], label: t.elementBar.fonts.bold },
    { value: FONT_FAMILY["Comic Shanns"], label: t.elementBar.fonts.mono },
    { value: FONT_FAMILY.Helvetica, label: t.elementBar.fonts.classic },
  ];

  const handleFontFamily = (family: number) => {
    updateTargetElements(
      textIdSet,
      (el) => ({ ...el, fontFamily: family }),
      { currentItemFontFamily: family }
    );
  };

  const handleFontSize = (nextSize: number) => {
    const clamped = Math.max(10, Math.min(120, nextSize));
    updateTargetElements(
      textIdSet,
      (el) => {
        const prevSize = el.fontSize || 20;
        const ratio = clamped / prevSize;
        return {
          ...el,
          fontSize: clamped,
          width: Math.max(20, el.width * ratio),
          height: Math.max(16, el.height * ratio),
        };
      },
      { currentItemFontSize: clamped }
    );
  };

  const handleToggleBold = () => {
    const isBold = primaryText?.fontFamily === FONT_FAMILY["Lilita One"];
    const nextFamily = isBold ? FONT_FAMILY.Nunito : FONT_FAMILY["Lilita One"];
    handleFontFamily(nextFamily);
  };

  const handleApplyListStyle = (mode: "none" | "bullet" | "numbered" | "check") => {
    updateTargetElements(textIdSet, (el) => {
      const raw = el.originalText ?? el.text ?? "";
      const cleanedLines = raw
        .split("\n")
        .map((l) => l.replace(/^\s*(?:•|-|☐|☑|\d+\.)\s+/, ""));
      const nextText = cleanedLines
        .map((l, idx) => {
          if (mode === "none") return l;
          if (mode === "bullet") return `• ${l}`;
          if (mode === "numbered") return `${idx + 1}. ${l}`;
          return `☐ ${l}`;
        })
        .join("\n");
      return {
        ...el,
        text: nextText,
        originalText: nextText,
        textAlign: mode === "none" ? el.textAlign : "left",
      };
    });
    setOpenPopover(null);
  };

  const handleLineHeight = (lh: number) => {
    updateTargetElements(textIdSet, (el) => {
      const prevLh = el.lineHeight || 1.25;
      const ratio = lh / prevLh;
      return {
        ...el,
        lineHeight: lh,
        height: Math.max(16, el.height * ratio),
      };
    });
    setOpenPopover(null);
  };

  const handleToggleUppercase = () => {
    updateTargetElements(textIdSet, (el) => {
      const raw = el.originalText ?? el.text ?? "";
      const isUpper = raw === raw.toUpperCase() && raw !== raw.toLowerCase();
      const nextText = isUpper ? raw.toLowerCase() : raw.toUpperCase();
      return {
        ...el,
        text: nextText,
        originalText: nextText,
      };
    });
  };

  const applyBoxStyleToText = (patch: {
    backgroundColor?: string;
    strokeColor?: string;
    strokeWidth?: number;
    strokeStyle?: "solid" | "dashed" | "dotted";
  }) => {
    if (!primaryText) return;
    // If text is already inside a container, update that container
    if (primaryText.containerId) {
      updateTargetElements(new Set([primaryText.containerId]), (el) => ({
        ...el,
        ...patch,
        fillStyle:
          patch.backgroundColor && patch.backgroundColor !== "transparent"
            ? "solid"
            : el.fillStyle || "solid",
      }));
      return;
    }

    // Standalone text -> wrap it in a snug bound rectangle container!
    const padX = 16;
    const padY = 10;
    const boxW = Math.max(64, primaryText.width + padX * 2);
    const boxH = Math.max(40, primaryText.height + padY * 2);
    const created = convertToExcalidrawElements([
      {
        type: "rectangle",
        x: primaryText.x - padX,
        y: primaryText.y - padY,
        width: boxW,
        height: boxH,
        backgroundColor: patch.backgroundColor ?? "transparent",
        strokeColor: patch.strokeColor ?? "transparent",
        strokeWidth: patch.strokeWidth ?? 2,
        strokeStyle: patch.strokeStyle ?? "solid",
        fillStyle: "solid",
        roughness: 0,
        roundness: { type: 3 },
      } as never,
    ]) as unknown as AnyElement[];

    const rect = created[0];
    if (!rect) return;

    const boundRect: AnyElement = {
      ...rect,
      boundElements: [{ id: primaryText.id, type: "text" }],
      version: 1,
      versionNonce: Math.floor(Math.random() * 2_000_000_000),
      updated: Date.now(),
    };

    const current = api.getSceneElements() as unknown as (AnyElement & { index?: unknown })[];
    const result: (AnyElement & { index?: unknown })[] = [];
    for (const el of current) {
      const { index: _ignored, ...cleanEl } = el;
      void _ignored;
      if (el.id === primaryText.id) {
        const { index: _rectIdx, ...cleanRect } = boundRect as AnyElement & { index?: unknown };
        void _rectIdx;
        // Place container right before the text so text renders cleanly on top
        result.push(cleanRect);
        result.push({
          ...cleanEl,
          containerId: boundRect.id,
          textAlign: el.textAlign || "center",
          verticalAlign: "middle",
          version: (el.version || 0) + 1,
          versionNonce: Math.floor(Math.random() * 2_000_000_000),
          updated: Date.now(),
        });
      } else {
        result.push(cleanEl);
      }
    }

    api.updateScene({
      elements: result as never,
      appState: { selectedElementIds: { [boundRect.id]: true } },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  const handleEditLink = () => {
    const currentLink = primaryAny.link || "";
    const input = window.prompt(t.elementBar.linkPrompt, currentLink);
    if (input === null) return;
    const trimmed = input.trim();
    const allTargets = new Set([...selectedSet, ...textIdSet]);
    updateTargetElements(allTargets, (el) => ({
      ...el,
      link: trimmed ? trimmed : null,
    }));
  };

  const handleDownloadImage = () => {
    if (!primaryImage?.fileId) return;
    const file = api.getFiles()[primaryImage.fileId];
    if (!file?.dataURL) return;
    const a = document.createElement("a");
    a.href = file.dataURL;
    const ext = (file.mimeType || "image/png").split("/")[1] || "png";
    a.download = `kairo-image.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleReplaceImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !primaryImage) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataURL = reader.result as string;
      const newFileId = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      api.addFiles([
        {
          id: newFileId as never,
          dataURL: dataURL as never,
          mimeType: (file.type || "image/png") as never,
          created: Date.now(),
        },
      ]);
      const targetSet = new Set([primaryImage.id]);
      updateTargetElements(targetSet, (el) => ({
        ...el,
        fileId: newFileId,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleFlipImageHorizontal = () => {
    if (!primaryImage) return;
    const curScale = primaryImage.scale || [1, 1];
    const nextScale: [number, number] = [curScale[0] === -1 ? 1 : -1, curScale[1]];
    updateTargetElements(new Set([primaryImage.id]), (el) => ({
      ...el,
      scale: nextScale,
    }));
  };

  const handleResetImageOriginalSize = () => {
    if (!primaryImage?.fileId) return;
    const file = api.getFiles()[primaryImage.fileId];
    if (!file?.dataURL) return;
    const img = new Image();
    img.onload = () => {
      updateTargetElements(new Set([primaryImage.id]), (el) => ({
        ...el,
        width: img.naturalWidth,
        height: img.naturalHeight,
      }));
    };
    img.src = file.dataURL;
  };

  const handleOpenImageInfo = () => {
    if (openPopover === "imageInfo") {
      setOpenPopover(null);
      return;
    }
    setOpenPopover("imageInfo");
    if (primaryImage?.fileId) {
      const file = api.getFiles()[primaryImage.fileId];
      if (file?.dataURL) {
        const img = new Image();
        img.onload = () => setNaturalDims({ w: img.naturalWidth, h: img.naturalHeight });
        img.src = file.dataURL;
      }
    }
  };

  const handleTextColor = (color: string) => {
    updateTargetElements(
      textIdSet,
      (el) => ({ ...el, strokeColor: color }),
      { currentItemStrokeColor: color }
    );
  };

  const handleTextAlign = (align: "left" | "center" | "right") => {
    updateTargetElements(
      textIdSet,
      (el) => ({ ...el, textAlign: align }),
      { currentItemTextAlign: align }
    );
  };

  const handleStrokeColor = (color: string) => {
    updateTargetElements(
      shapeIdSet,
      (el) => ({ ...el, strokeColor: color }),
      { currentItemStrokeColor: color }
    );
  };

  const handleStrokeWidth = (width: number) => {
    updateTargetElements(
      shapeIdSet,
      (el) => ({ ...el, strokeWidth: width }),
      { currentItemStrokeWidth: width }
    );
  };

  const handleStrokeStyle = (style: "solid" | "dashed" | "dotted") => {
    updateTargetElements(
      shapeIdSet,
      (el) => ({ ...el, strokeStyle: style }),
      { currentItemStrokeStyle: style }
    );
  };

  const handleFillColor = (color: string) => {
    updateTargetElements(
      fillableIdSet,
      (el) => ({
        ...el,
        backgroundColor: color,
        fillStyle: color === "transparent" ? el.fillStyle || "solid" : "solid",
      }),
      { currentItemBackgroundColor: color }
    );
  };

  const handleConvertShape = (targetType: "rectangle" | "ellipse" | "diamond") => {
    updateTargetElements(fillableIdSet, (el) => ({
      ...el,
      type: targetType,
    }));
    setOpenPopover(null);
  };

  const handleOpacity = (opacity: number) => {
    const allTargets = new Set([...selectedSet, ...textIdSet]);
    updateTargetElements(
      allTargets,
      (el) => ({ ...el, opacity }),
      { currentItemOpacity: opacity }
    );
  };

  const handleDelete = () => {
    const allTargets = new Set([...selectedSet, ...textIdSet]);
    updateTargetElements(allTargets, (el) => ({ ...el, isDeleted: true }), {
      selectedElementIds: {},
    });
  };

  const isLocked = selectedElements.some((el) => el.locked);
  const canGroup = selectedElements.length >= 2;
  const isGrouped = selectedElements.some(
    (el) => Array.isArray(el.groupIds) && el.groupIds.length > 0
  );

  const handleToggleLock = () => {
    const nextLocked = !isLocked;
    const allTargets = new Set([...selectedSet, ...textIdSet]);
    updateTargetElements(allTargets, (el) => ({ ...el, locked: nextLocked }));
  };

  const handleDuplicate = () => {
    const current = api.getSceneElements() as unknown as (AnyElement & { index?: unknown })[];
    const groupSet = new Set([...selectedSet, ...textIdSet]);
    const idMap = new Map<string, string>();
    current.forEach((el) => {
      if (groupSet.has(el.id)) {
        idMap.set(el.id, `dup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      }
    });

    const clones: (AnyElement & { index?: unknown })[] = [];
    const newSelected: Record<string, true> = {};

    current.forEach((el) => {
      const newId = idMap.get(el.id);
      if (!newId) return;
      const { index: _ignored, ...withoutIndex } = el;
      void _ignored;
      const newContainerId =
        el.containerId && idMap.has(el.containerId)
          ? idMap.get(el.containerId)!
          : el.containerId ?? null;
      const newBound = Array.isArray(el.boundElements)
        ? el.boundElements
            .map((b) => (idMap.has(b.id) ? { ...b, id: idMap.get(b.id)! } : null))
            .filter(Boolean)
        : el.boundElements;

      clones.push({
        ...withoutIndex,
        id: newId,
        x: el.x + 28,
        y: el.y + 28,
        locked: false,
        containerId: newContainerId,
        boundElements: newBound as AnyElement["boundElements"],
        version: 1,
        versionNonce: Math.floor(Math.random() * 2_000_000_000),
        updated: Date.now(),
      });

      if (selectedSet.has(el.id)) {
        newSelected[newId] = true;
      }
    });

    if (clones.length === 0) return;
    api.updateScene({
      elements: [...current, ...clones] as never,
      appState: { selectedElementIds: newSelected },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  const handleGroup = () => {
    const newGroupId = `grp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const allTargets = new Set([...selectedSet, ...textIdSet]);
    updateTargetElements(allTargets, (el) => ({
      ...el,
      groupIds: [...(el.groupIds || []), newGroupId],
    }));
  };

  const handleUngroup = () => {
    const allTargets = new Set([...selectedSet, ...textIdSet]);
    updateTargetElements(allTargets, (el) => ({
      ...el,
      groupIds: [],
    }));
  };

  const handleLayerOrder = (direction: "back" | "backward" | "forward" | "front") => {
    const current = api.getSceneElements() as unknown as (AnyElement & { index?: unknown })[];
    const groupSet = new Set([...selectedSet, ...textIdSet]);
    const moving = current.filter((el) => groupSet.has(el.id));
    if (moving.length === 0) return;

    let reordered: (AnyElement & { index?: unknown })[];

    if (direction === "back") {
      const rest = current.filter((el) => !groupSet.has(el.id));
      reordered = [...moving, ...rest];
    } else if (direction === "front") {
      const rest = current.filter((el) => !groupSet.has(el.id));
      reordered = [...rest, ...moving];
    } else if (direction === "backward") {
      const firstIdx = current.findIndex((el) => groupSet.has(el.id));
      if (firstIdx <= 0) return;
      // Find the closest non-deleted element before firstIdx
      let targetIdx = firstIdx - 1;
      while (targetIdx > 0 && current[targetIdx].isDeleted) {
        targetIdx--;
      }
      // If that element is bound text, also step before its container
      const prevEl = current[targetIdx];
      if (prevEl?.containerId) {
        const containerIdx = current.findIndex((el) => el.id === prevEl.containerId);
        if (containerIdx >= 0 && containerIdx < targetIdx) {
          targetIdx = containerIdx;
        }
      }
      const rest = current.filter((el) => !groupSet.has(el.id));
      const anchorId = current[targetIdx].id;
      const insertAt = rest.findIndex((el) => el.id === anchorId);
      if (insertAt < 0) return;
      reordered = [...rest.slice(0, insertAt), ...moving, ...rest.slice(insertAt)];
    } else {
      // forward
      let lastIdx = -1;
      for (let i = current.length - 1; i >= 0; i--) {
        if (groupSet.has(current[i].id)) {
          lastIdx = i;
          break;
        }
      }
      if (lastIdx < 0 || lastIdx >= current.length - 1) return;
      let targetIdx = lastIdx + 1;
      while (targetIdx < current.length - 1 && current[targetIdx].isDeleted) {
        targetIdx++;
      }
      // If that element has bound text right after it, step past the bound text too
      const nextEl = current[targetIdx];
      for (let i = targetIdx + 1; i < current.length; i++) {
        if (current[i].containerId === nextEl.id) {
          targetIdx = i;
        }
      }
      const rest = current.filter((el) => !groupSet.has(el.id));
      const anchorId = current[targetIdx].id;
      const insertAfter = rest.findIndex((el) => el.id === anchorId);
      if (insertAfter < 0) return;
      reordered = [
        ...rest.slice(0, insertAfter + 1),
        ...moving,
        ...rest.slice(insertAfter + 1),
      ];
    }

    const finalized = reordered.map((el) => {
      const { index: _ignored, ...withoutIndex } = el;
      void _ignored;
      return {
        ...withoutIndex,
        version: (el.version || 0) + 1,
        versionNonce: Math.floor(Math.random() * 2_000_000_000),
        updated: Date.now(),
      };
    });

    api.updateScene({
      elements: finalized as never,
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  return (
    <div
      ref={barRef}
      className={`kairo-element-toolbar ${toolbarAtTop ? "below-top-dock" : ""}`}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Image Controls (Replace, Download, Crop/Mask, Flip, Comment, Original Size, Info) */}
      {primaryImage && (
        <>
          <input
            ref={replaceImgInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleReplaceImageFile}
          />
          <button
            type="button"
            className="kairo-et-btn"
            onClick={() => replaceImgInputRef.current?.click()}
            title={t.imageTools.replace}
          >
            <ImageUp size={15} />
          </button>
          <button
            type="button"
            className="kairo-et-btn"
            onClick={handleDownloadImage}
            title={t.imageTools.download}
          >
            <Download size={15} />
          </button>
          <span className="kairo-et-btn-wrap">
            <button
              type="button"
              className="kairo-et-btn"
              onClick={() => onStartCropImage?.(primaryImage.id)}
              aria-label={t.imageTools.crop}
            >
              <Crop size={15} />
            </button>
            <span className="kairo-et-tooltip" role="tooltip">
              <span>{t.imageTools.crop}</span>
              <span className="kairo-et-tooltip-badge">
                {t.imageTools.cropShortcutBadge}
              </span>
            </span>
          </span>
          <button
            type="button"
            className={`kairo-et-btn ${primaryImage.scale?.[0] === -1 ? "active" : ""}`}
            onClick={handleFlipImageHorizontal}
            title={t.imageTools.flipH}
          >
            <FlipHorizontal2 size={15} />
          </button>
          <button
            type="button"
            className="kairo-et-btn"
            onClick={handleResetImageOriginalSize}
            title={t.imageTools.originalSize}
          >
            <Maximize2 size={15} />
          </button>
          {onAddCommentAt && (
            <button
              type="button"
              className="kairo-et-btn"
              onClick={() =>
                onAddCommentAt(
                  primaryImage.x + primaryImage.width - 20,
                  primaryImage.y + 20
                )
              }
              title={t.imageTools.addComment}
            >
              <MessageSquare size={15} />
            </button>
          )}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "imageInfo" ? "active" : ""}`}
              onClick={handleOpenImageInfo}
              title={t.imageTools.info}
            >
              <Info size={15} />
            </button>
            {openPopover === "imageInfo" && (
              <div className="kairo-et-popover" style={{ minWidth: 220 }}>
                <div className="kairo-submenu-title">{t.imageTools.info}</div>
                <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--kairo-text-muted)" }}>
                      {t.imageTools.dimensions}
                    </span>
                    <strong>
                      {Math.round(primaryImage.width)} × {Math.round(primaryImage.height)} px
                    </strong>
                  </div>
                  {naturalDims && (
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "var(--kairo-text-muted)" }}>
                        {t.imageTools.naturalSize}
                      </span>
                      <strong>
                        {naturalDims.w} × {naturalDims.h} px
                      </strong>
                    </div>
                  )}
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--kairo-text-muted)" }}>
                      {t.imageTools.fileType}
                    </span>
                    <strong>
                      {(primaryImage.fileId &&
                        api.getFiles()[primaryImage.fileId]?.mimeType) ||
                        "image/png"}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="kairo-et-sep" />
        </>
      )}

      {/* Arrow Controls (Miro-style: Start / Swap / End | Type & Style / Color | Add Text) */}
      {primaryArrow && (
        <>
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn kairo-et-head-btn ${openPopover === "arrowStart" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "arrowStart" ? null : "arrowStart")
              }
              title={t.elementBar.arrowStart}
            >
              {(primaryArrow.startArrowhead ?? null) === null ? (
                <span className="kairo-et-none-label">
                  {t.elementBar.arrowheadNone}
                </span>
              ) : (
                <ArrowheadIcon
                  value={primaryArrow.startArrowhead ?? null}
                  side="start"
                />
              )}
            </button>
            {openPopover === "arrowStart" && (
              <div className="kairo-et-popover kairo-et-arrow-popover">
                <div className="kairo-et-popover-heading">{t.elementBar.arrowStart}</div>
                <div className="kairo-et-arrow-grid">
                  {arrowheadOptions.map((opt) => {
                    const current = primaryArrow.startArrowhead ?? null;
                    const isSelected =
                      current === opt.value ||
                      (opt.value === "circle" && current === "dot");
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        className={`kairo-et-arrow-cell ${isSelected ? "active" : ""}`}
                        onClick={() => handleSetArrowhead("start", opt.value)}
                        title={opt.label}
                      >
                        {opt.value === null ? (
                          <span className="kairo-et-arrow-none-text">{opt.label}</span>
                        ) : (
                          <ArrowheadIcon value={opt.value} side="start" size="lg" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="kairo-et-btn"
            onClick={handleSwapArrowheads}
            title={t.elementBar.swapEnds}
          >
            <RefreshCw size={15} />
          </button>

          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn kairo-et-head-btn ${openPopover === "arrowEnd" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "arrowEnd" ? null : "arrowEnd")
              }
              title={t.elementBar.arrowEnd}
            >
              {(primaryArrow.endArrowhead ?? null) === null ? (
                <span className="kairo-et-none-label">
                  {t.elementBar.arrowheadNone}
                </span>
              ) : (
                <ArrowheadIcon
                  value={primaryArrow.endArrowhead ?? null}
                  side="end"
                />
              )}
            </button>
            {openPopover === "arrowEnd" && (
              <div className="kairo-et-popover kairo-et-arrow-popover">
                <div className="kairo-et-popover-heading">{t.elementBar.arrowEnd}</div>
                <div className="kairo-et-arrow-grid">
                  {arrowheadOptions.map((opt) => {
                    const current = primaryArrow.endArrowhead ?? null;
                    const isSelected =
                      current === opt.value ||
                      (opt.value === "circle" && current === "dot");
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        className={`kairo-et-arrow-cell ${isSelected ? "active" : ""}`}
                        onClick={() => handleSetArrowhead("end", opt.value)}
                        title={opt.label}
                      >
                        {opt.value === null ? (
                          <span className="kairo-et-arrow-none-text">{opt.label}</span>
                        ) : (
                          <ArrowheadIcon value={opt.value} side="end" size="lg" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="kairo-et-sep" />

          {/* Line Type, Thickness & Stroke Style Popover */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn kairo-et-btn-stacked ${openPopover === "lineType" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "lineType" ? null : "lineType")
              }
              title={t.elementBar.lineType}
            >
              <svg width="18" height="14" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                {primaryArrow.elbowed ? (
                  <path d="M4 14h7V4h9" />
                ) : primaryArrow.roundness ? (
                  <path d="M3 10c3-7 6-7 9 0s6 7 9 0" />
                ) : (
                  <path d="M4 15 20 3" />
                )}
              </svg>
              <span className="kairo-et-micro-label">{t.elementBar.typeShort}</span>
            </button>

            {openPopover === "lineType" && (
              <div className="kairo-et-popover kairo-et-type-popover">
                <div className="kairo-et-popover-heading">{t.elementBar.lineType}</div>
                <div className="kairo-segmented" style={{ padding: "0 0 14px", gap: 6 }}>
                  <button
                    type="button"
                    className={`kairo-seg-btn kairo-et-seg-labeled ${!primaryArrow.roundness && !primaryArrow.elbowed ? "active" : ""}`}
                    onClick={() => handleLineCurveType("straight")}
                    title={t.elementBar.straight}
                  >
                    <svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <path d="M4 14 22 4" />
                    </svg>
                    <span>{t.elementBar.straight}</span>
                  </button>
                  <button
                    type="button"
                    className={`kairo-seg-btn kairo-et-seg-labeled ${primaryArrow.elbowed ? "active" : ""}`}
                    onClick={() => handleLineCurveType("elbow")}
                    title={t.elementBar.elbow}
                  >
                    <svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 14h9V4h9" />
                    </svg>
                    <span>{t.elementBar.elbow.replace(/\s*\(.*?\)\s*/, "")}</span>
                  </button>
                  <button
                    type="button"
                    className={`kairo-seg-btn kairo-et-seg-labeled ${primaryArrow.roundness && !primaryArrow.elbowed ? "active" : ""}`}
                    onClick={() => handleLineCurveType("curved")}
                    title={t.elementBar.curved}
                  >
                    <svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <path d="M3 10c3.5-8 6.5-8 10 0s6.5 8 10 0" />
                    </svg>
                    <span>{t.elementBar.curved}</span>
                  </button>
                </div>

                <div className="kairo-et-popover-row" style={{ marginBottom: 8 }}>
                  <span className="kairo-et-popover-heading" style={{ margin: 0 }}>
                    {t.elementBar.strokeWidth}
                  </span>
                  <span className="kairo-et-popover-badge">
                    {primaryArrow.strokeWidth || 2}px
                  </span>
                </div>
                <input
                  type="range"
                  className="kairo-et-range"
                  min={1}
                  max={12}
                  step={1}
                  value={primaryArrow.strokeWidth || 2}
                  onChange={(e) => handleStrokeWidth(Number(e.target.value))}
                  style={{ width: "100%", marginBottom: 14 }}
                />

                <div className="kairo-et-popover-heading">{t.elementBar.strokeStyle}</div>
                <div className="kairo-segmented" style={{ padding: 0, gap: 6 }}>
                  {(["solid", "dashed", "dotted"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`kairo-seg-btn kairo-et-seg-labeled ${(primaryArrow.strokeStyle || "solid") === st ? "active" : ""}`}
                      onClick={() => handleStrokeStyle(st)}
                      title={t.elementBar[st]}
                    >
                      <StrokeStyleIcon styleType={st} />
                      <span>{t.elementBar[st]}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Arrow Color & Opacity Swatch (Miro-style circular dot + 5-col palette card) */}
          {isArrowOnly && (
            <div style={{ position: "relative" }}>
              <button
                type="button"
                className={`kairo-et-swatch-btn ${openPopover === "strokeColor" ? "active" : ""}`}
                onClick={() =>
                  setOpenPopover(openPopover === "strokeColor" ? null : "strokeColor")
                }
                title={t.elementBar.lineColor}
              >
                <span
                  className="kairo-et-swatch-dot"
                  style={{ background: primaryArrow.strokeColor || "#0f172a" }}
                />
              </button>
              {openPopover === "strokeColor" && (
                <div className="kairo-et-popover kairo-et-color-popover">
                  <div className="kairo-et-popover-heading">
                    {t.elementBar.defaultColors}
                  </div>
                  <div className="kairo-et-color-grid">
                    {TEXT_AND_STROKE_COLORS.map((color) => {
                      const selected =
                        (primaryArrow.strokeColor || "").toLowerCase() ===
                        color.toLowerCase();
                      return (
                        <button
                          key={color}
                          type="button"
                          className={`kairo-et-color-circle ${selected ? "selected" : ""}`}
                          style={{ background: color }}
                          onClick={() => handleStrokeColor(color)}
                          title={color}
                        >
                          {selected && (
                            <Check
                              size={16}
                              strokeWidth={2.7}
                              color={isLightHex(color) ? "#0f172a" : "#ffffff"}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="kairo-divider" style={{ margin: "12px 0" }} />

                  <div className="kairo-et-custom-color-row">
                    <span className="kairo-et-popover-heading" style={{ margin: 0 }}>
                      {t.elementBar.customColor}
                    </span>
                    <label className="kairo-et-custom-color-pill">
                      <span
                        className="kairo-et-custom-color-preview"
                        style={{ background: primaryArrow.strokeColor || "#0f172a" }}
                      />
                      <span>
                        {(primaryArrow.strokeColor || "#0f172a").toUpperCase()}
                      </span>
                      <input
                        type="color"
                        value={
                          primaryArrow.strokeColor?.startsWith("#")
                            ? primaryArrow.strokeColor
                            : "#0f172a"
                        }
                        onChange={(e) => handleStrokeColor(e.target.value)}
                      />
                    </label>
                  </div>

                  <div className="kairo-divider" style={{ margin: "12px 0" }} />

                  <div className="kairo-et-popover-row" style={{ marginBottom: 6 }}>
                    <span className="kairo-et-popover-heading" style={{ margin: 0 }}>
                      {t.elementBar.opacity}
                    </span>
                    <span className="kairo-et-popover-badge">
                      {primaryAny.opacity ?? 100}%
                    </span>
                  </div>
                  <input
                    type="range"
                    className="kairo-et-range"
                    min={10}
                    max={100}
                    step={5}
                    value={primaryAny.opacity ?? 100}
                    onChange={(e) => handleOpacity(Number(e.target.value))}
                    style={{ width: "100%" }}
                  />
                </div>
              )}
            </div>
          )}

          <div className="kairo-et-sep" />

          <button
            type="button"
            className="kairo-et-btn"
            onClick={handleAddArrowLabel}
            title={t.elementBar.addArrowText}
          >
            <Type size={15} />
            <span style={{ fontSize: 10, fontWeight: 700, marginLeft: 1, marginTop: 4 }}>+</span>
          </button>

          {(primaryFillable || primaryText) && <div className="kairo-et-sep" />}
        </>
      )}

      {/* Switch Shape (Convert to Rectangle / Ellipse / Diamond) */}
      {primaryFillable && (
        <>
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "convert" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "convert" ? null : "convert")
              }
              title={t.elementBar.convertTo}
            >
              {primaryFillable.type === "ellipse" ? (
                <Circle size={15} />
              ) : primaryFillable.type === "diamond" ? (
                <Diamond size={15} />
              ) : (
                <Square size={15} />
              )}
            </button>
            {openPopover === "convert" && (
              <div className="kairo-et-popover" style={{ minWidth: 165 }}>
                <div className="kairo-submenu-title">{t.elementBar.convertTo}</div>
                <div className="kairo-submenu-list">
                  <button
                    type="button"
                    className={`kairo-submenu-item ${primaryFillable.type === "rectangle" ? "active" : ""}`}
                    onClick={() => handleConvertShape("rectangle")}
                  >
                    <Square size={15} /> {t.shapes.rectangle}
                  </button>
                  <button
                    type="button"
                    className={`kairo-submenu-item ${primaryFillable.type === "ellipse" ? "active" : ""}`}
                    onClick={() => handleConvertShape("ellipse")}
                  >
                    <Circle size={15} /> {t.shapes.ellipse}
                  </button>
                  <button
                    type="button"
                    className={`kairo-submenu-item ${primaryFillable.type === "diamond" ? "active" : ""}`}
                    onClick={() => handleConvertShape("diamond")}
                  >
                    <Diamond size={15} /> {t.shapes.diamond}
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="kairo-et-sep" />
        </>
      )}

      {/* Text Controls */}
      {primaryText && (
        <>
          <select
            className="kairo-et-select"
            value={primaryText.fontFamily || FONT_FAMILY.Excalifont}
            onChange={(e) => handleFontFamily(Number(e.target.value))}
            title={t.elementBar.font}
          >
            {fontOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="kairo-et-stepper" title={t.elementBar.fontSize}>
            <button
              type="button"
              onClick={() => handleFontSize((primaryText.fontSize || 20) - 2)}
            >
              −
            </button>
            <span>{Math.round(primaryText.fontSize || 20)}</span>
            <button
              type="button"
              onClick={() => handleFontSize((primaryText.fontSize || 20) + 2)}
            >
              +
            </button>
          </div>

          <button
            type="button"
            className={`kairo-et-btn ${primaryText.fontFamily === FONT_FAMILY["Lilita One"] ? "active" : ""}`}
            onClick={handleToggleBold}
            title={t.elementBar.bold}
          >
            <Bold size={15} />
          </button>

          <button
            type="button"
            className="kairo-et-btn"
            onClick={handleToggleUppercase}
            title={t.elementBar.toggleUppercase}
          >
            <CaseSensitive size={16} />
          </button>

          {/* Expandable Alignment Popover */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "textAlign" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "textAlign" ? null : "textAlign")
              }
              title={t.elementBar.alignment}
            >
              {primaryText.textAlign === "center" ? (
                <AlignCenter size={15} />
              ) : primaryText.textAlign === "right" ? (
                <AlignRight size={15} />
              ) : (
                <AlignLeft size={15} />
              )}
            </button>
            {openPopover === "textAlign" && (
              <div
                className="kairo-et-popover"
                style={{ minWidth: 0, display: "flex", gap: 4, padding: 6 }}
              >
                <button
                  type="button"
                  className={`kairo-et-btn ${(!primaryText.textAlign || primaryText.textAlign === "left") ? "active" : ""}`}
                  onClick={() => {
                    handleTextAlign("left");
                    setOpenPopover(null);
                  }}
                  title={t.elementBar.alignLeft}
                >
                  <AlignLeft size={15} />
                </button>
                <button
                  type="button"
                  className={`kairo-et-btn ${primaryText.textAlign === "center" ? "active" : ""}`}
                  onClick={() => {
                    handleTextAlign("center");
                    setOpenPopover(null);
                  }}
                  title={t.elementBar.alignCenter}
                >
                  <AlignCenter size={15} />
                </button>
                <button
                  type="button"
                  className={`kairo-et-btn ${primaryText.textAlign === "right" ? "active" : ""}`}
                  onClick={() => {
                    handleTextAlign("right");
                    setOpenPopover(null);
                  }}
                  title={t.elementBar.alignRight}
                >
                  <AlignRight size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Expandable Lists Popover (Bullets / Numbered / Checklist / None) */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "textLists" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "textLists" ? null : "textLists")
              }
              title={t.elementBar.listMenu}
            >
              <List size={15} />
            </button>
            {openPopover === "textLists" && (
              <div
                className="kairo-et-popover"
                style={{ minWidth: 0, display: "flex", gap: 4, padding: 6 }}
              >
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => handleApplyListStyle("bullet")}
                  title={t.elementBar.bulletList}
                >
                  <List size={15} />
                </button>
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => handleApplyListStyle("numbered")}
                  title={t.elementBar.numberedList}
                >
                  <ListOrdered size={15} />
                </button>
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => handleApplyListStyle("check")}
                  title={t.elementBar.checkList}
                >
                  <CheckSquare size={15} />
                </button>
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => handleApplyListStyle("none")}
                  title={t.elementBar.noList}
                >
                  <Ban size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Line Height Popover */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "textLineHeight" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(
                  openPopover === "textLineHeight" ? null : "textLineHeight"
                )
              }
              title={t.elementBar.lineHeight}
            >
              <MoveVertical size={15} />
            </button>
            {openPopover === "textLineHeight" && (
              <div className="kairo-et-popover" style={{ minWidth: 140 }}>
                <div className="kairo-submenu-title">{t.elementBar.lineHeight}</div>
                <div className="kairo-submenu-list">
                  {[1.0, 1.15, 1.25, 1.5, 2.0].map((lh) => (
                    <button
                      key={lh}
                      type="button"
                      className={`kairo-submenu-item ${Math.abs((primaryText.lineHeight || 1.25) - lh) < 0.03 ? "active" : ""}`}
                      onClick={() => handleLineHeight(lh)}
                    >
                      <span>{lh.toFixed(lh === 1 || lh === 2 ? 1 : 2)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className={`kairo-et-btn ${primaryAny.link ? "active" : ""}`}
            onClick={handleEditLink}
            title={t.elementBar.addLink}
          >
            <Link2 size={15} />
          </button>

          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="kairo-et-color-trigger"
              onClick={() =>
                setOpenPopover(openPopover === "textColor" ? null : "textColor")
              }
              title={t.elementBar.textColor}
            >
              <span
                className="kairo-et-color-dot"
                style={{ background: primaryText.strokeColor || "#0f172a" }}
              />
              <span>A</span>
            </button>
            {openPopover === "textColor" && (
              <div className="kairo-et-popover kairo-et-color-popover">
                <div className="kairo-et-popover-heading">{t.elementBar.textColor}</div>
                <div className="kairo-et-color-grid">
                  {TEXT_AND_STROKE_COLORS.map((color) => {
                    const selected =
                      (primaryText.strokeColor || "").toLowerCase() ===
                      color.toLowerCase();
                    return (
                      <button
                        key={color}
                        type="button"
                        className={`kairo-et-color-circle ${selected ? "selected" : ""}`}
                        style={{ background: color }}
                        onClick={() => handleTextColor(color)}
                        title={color}
                      >
                        {selected && (
                          <Check
                            size={16}
                            strokeWidth={2.7}
                            color={isLightHex(color) ? "#0f172a" : "#ffffff"}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="kairo-divider" style={{ margin: "12px 0" }} />
                <div className="kairo-et-custom-color-row">
                  <span className="kairo-et-popover-heading" style={{ margin: 0 }}>
                    {t.elementBar.customColor}
                  </span>
                  <label className="kairo-et-custom-color-pill">
                    <span
                      className="kairo-et-custom-color-preview"
                      style={{ background: primaryText.strokeColor || "#0f172a" }}
                    />
                    <span>{(primaryText.strokeColor || "#0f172a").toUpperCase()}</span>
                    <input
                      type="color"
                      value={
                        primaryText.strokeColor?.startsWith("#")
                          ? primaryText.strokeColor
                          : "#0f172a"
                      }
                      onChange={(e) => handleTextColor(e.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Standalone Text Highlight / Background & Border (auto-wraps text in a clean box) */}
          {!primaryFillable && !primaryArrow && (
            <>
              <div style={{ position: "relative" }}>
                <button
                  type="button"
                  className={`kairo-et-btn ${openPopover === "textHighlight" ? "active" : ""}`}
                  onClick={() =>
                    setOpenPopover(
                      openPopover === "textHighlight" ? null : "textHighlight"
                    )
                  }
                  title={t.elementBar.textHighlight}
                >
                  <Highlighter size={15} />
                </button>
                {openPopover === "textHighlight" && (
                  <div className="kairo-et-popover kairo-et-color-popover">
                    <div className="kairo-et-popover-heading">
                      {t.elementBar.textHighlight}
                    </div>
                    <div className="kairo-et-color-grid">
                      <button
                        type="button"
                        className="kairo-et-color-circle"
                        style={{ background: "#ffffff" }}
                        onClick={() => {
                          applyBoxStyleToText({ backgroundColor: "transparent" });
                          setOpenPopover(null);
                        }}
                        title={t.elementBar.transparent}
                      >
                        <Ban size={14} color="#64748b" />
                      </button>
                      {FILL_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className="kairo-et-color-circle"
                          style={{ background: color }}
                          onClick={() => {
                            applyBoxStyleToText({ backgroundColor: color });
                            setOpenPopover(null);
                          }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ position: "relative" }}>
                <button
                  type="button"
                  className={`kairo-et-btn ${openPopover === "textBorder" ? "active" : ""}`}
                  onClick={() =>
                    setOpenPopover(
                      openPopover === "textBorder" ? null : "textBorder"
                    )
                  }
                  title={t.elementBar.textBorder}
                >
                  <Square size={15} />
                </button>
                {openPopover === "textBorder" && (
                  <div className="kairo-et-popover kairo-et-color-popover">
                    <div className="kairo-et-popover-heading">
                      {t.elementBar.textBorder}
                    </div>
                    <div className="kairo-et-color-grid">
                      <button
                        type="button"
                        className="kairo-et-color-circle"
                        style={{ background: "#ffffff" }}
                        onClick={() => {
                          applyBoxStyleToText({ strokeColor: "transparent" });
                          setOpenPopover(null);
                        }}
                        title={t.elementBar.transparent}
                      >
                        <Ban size={14} color="#64748b" />
                      </button>
                      {TEXT_AND_STROKE_COLORS.slice(0, 14).map((color) => (
                        <button
                          key={color}
                          type="button"
                          className="kairo-et-color-circle"
                          style={{ background: color }}
                          onClick={() => {
                            applyBoxStyleToText({ strokeColor: color, strokeWidth: 2 });
                            setOpenPopover(null);
                          }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}

      {/* Shape / Stroke Controls (skipped for arrow-only since color/thickness/style live in arrow popovers) */}
      {primaryShape && !isArrowOnly && (
        <>
          {primaryText && <div className="kairo-et-sep" />}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="kairo-et-color-trigger"
              onClick={() =>
                setOpenPopover(openPopover === "strokeColor" ? null : "strokeColor")
              }
              title={t.elementBar.strokeColor}
            >
              <span
                className="kairo-et-color-dot"
                style={{ background: primaryShape.strokeColor || "#0f172a" }}
              />
            </button>
            {openPopover === "strokeColor" && (
              <div className="kairo-et-popover kairo-et-color-popover">
                <div className="kairo-et-popover-heading">{t.elementBar.strokeColor}</div>
                <div className="kairo-et-color-grid">
                  {TEXT_AND_STROKE_COLORS.map((color) => {
                    const selected =
                      (primaryShape.strokeColor || "").toLowerCase() ===
                      color.toLowerCase();
                    return (
                      <button
                        key={color}
                        type="button"
                        className={`kairo-et-color-circle ${selected ? "selected" : ""}`}
                        style={{ background: color }}
                        onClick={() => handleStrokeColor(color)}
                        title={color}
                      >
                        {selected && (
                          <Check
                            size={16}
                            strokeWidth={2.7}
                            color={isLightHex(color) ? "#0f172a" : "#ffffff"}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="kairo-divider" style={{ margin: "12px 0" }} />
                <div className="kairo-et-custom-color-row">
                  <span className="kairo-et-popover-heading" style={{ margin: 0 }}>
                    {t.elementBar.customColor}
                  </span>
                  <label className="kairo-et-custom-color-pill">
                    <span
                      className="kairo-et-custom-color-preview"
                      style={{ background: primaryShape.strokeColor || "#0f172a" }}
                    />
                    <span>{(primaryShape.strokeColor || "#0f172a").toUpperCase()}</span>
                    <input
                      type="color"
                      value={
                        primaryShape.strokeColor?.startsWith("#")
                          ? primaryShape.strokeColor
                          : "#0f172a"
                      }
                      onChange={(e) => handleStrokeColor(e.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {primaryFillable && (
            <div style={{ position: "relative" }}>
              <button
                type="button"
                className="kairo-et-color-trigger"
                onClick={() =>
                  setOpenPopover(openPopover === "fillColor" ? null : "fillColor")
                }
                title={t.elementBar.fillColor}
              >
                {primaryFillable.backgroundColor === "transparent" ? (
                  <Ban size={14} />
                ) : (
                  <span
                    className="kairo-et-color-dot"
                    style={{
                      background: primaryFillable.backgroundColor || "#ffffff",
                      borderRadius: 4,
                    }}
                  />
                )}
              </button>
              {openPopover === "fillColor" && (
                <div className="kairo-et-popover kairo-et-color-popover">
                  <div className="kairo-et-popover-heading">{t.elementBar.fillColor}</div>
                  <div className="kairo-et-color-grid">
                    <button
                      type="button"
                      className={`kairo-et-color-circle ${primaryFillable.backgroundColor === "transparent" ? "selected" : ""}`}
                      style={{ background: "var(--kairo-surface)" }}
                      onClick={() => handleFillColor("transparent")}
                      title={t.elementBar.transparent}
                    >
                      <Ban size={16} color="var(--kairo-text-muted)" />
                    </button>
                    {FILL_COLORS.map((color) => {
                      const selected =
                        (primaryFillable.backgroundColor || "").toLowerCase() ===
                        color.toLowerCase();
                      return (
                        <button
                          key={color}
                          type="button"
                          className={`kairo-et-color-circle ${selected ? "selected" : ""}`}
                          style={{ background: color }}
                          onClick={() => handleFillColor(color)}
                          title={color}
                        >
                          {selected && (
                            <Check
                              size={16}
                              strokeWidth={2.7}
                              color={isLightHex(color) ? "#0f172a" : "#ffffff"}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="kairo-divider" style={{ margin: "12px 0" }} />
                  <div className="kairo-et-custom-color-row">
                    <span className="kairo-et-popover-heading" style={{ margin: 0 }}>
                      {t.elementBar.customColor}
                    </span>
                    <label className="kairo-et-custom-color-pill">
                      <span
                        className="kairo-et-custom-color-preview"
                        style={{
                          background:
                            primaryFillable.backgroundColor === "transparent"
                              ? "#ffffff"
                              : primaryFillable.backgroundColor || "#ffffff",
                        }}
                      />
                      <span>
                        {primaryFillable.backgroundColor === "transparent"
                          ? "—"
                          : (primaryFillable.backgroundColor || "#ffffff").toUpperCase()}
                      </span>
                      <input
                        type="color"
                        value={
                          primaryFillable.backgroundColor?.startsWith("#")
                            ? primaryFillable.backgroundColor
                            : "#ffffff"
                        }
                        onChange={(e) => handleFillColor(e.target.value)}
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {[1, 2, 4].map((w) => (
            <button
              key={w}
              type="button"
              className={`kairo-et-btn ${primaryShape.strokeWidth === w ? "active" : ""}`}
              onClick={() => handleStrokeWidth(w)}
              title={`${t.elementBar.strokeWidth}: ${w}px`}
            >
              {w}px
            </button>
          ))}

          {(["solid", "dashed", "dotted"] as const).map((st) => (
            <button
              key={st}
              type="button"
              className={`kairo-et-btn ${primaryShape.strokeStyle === st ? "active" : ""}`}
              onClick={() => handleStrokeStyle(st)}
              title={t.elementBar[st]}
            >
              {st === "solid" ? "—" : st === "dashed" ? "- -" : "···"}
            </button>
          ))}
        </>
      )}

      <div className="kairo-et-sep" />

      {/* Lock */}
      <button
        type="button"
        className={`kairo-et-btn ${isLocked ? "active" : ""}`}
        onClick={handleToggleLock}
        title={isLocked ? t.elementBar.unlock : t.elementBar.lock}
      >
        {isLocked ? <Lock size={15} /> : <Unlock size={15} />}
      </button>

      {/* More Options Menu (Miro-style: Opacity, Layers, Duplicate, Group, Delete) */}
      <div style={{ position: "relative" }}>
        <button
          type="button"
          className={`kairo-et-btn ${openPopover === "more" ? "active" : ""}`}
          onClick={() => setOpenPopover(openPopover === "more" ? null : "more")}
          title={t.elementBar.moreOptions}
        >
          <MoreVertical size={15} />
        </button>

        {openPopover === "more" && (
          <div
            className="kairo-et-popover align-right kairo-et-more-popover"
          >
            {/* Opacity */}
            <div className="kairo-et-popover-row" style={{ marginBottom: 6 }}>
              <span className="kairo-et-popover-heading" style={{ margin: 0 }}>
                {t.elementBar.opacity}
              </span>
              <span className="kairo-et-popover-badge">
                {primaryAny.opacity ?? 100}%
              </span>
            </div>
            <input
              type="range"
              className="kairo-et-range"
              min={10}
              max={100}
              step={5}
              value={primaryAny.opacity ?? 100}
              onChange={(e) => handleOpacity(Number(e.target.value))}
              style={{ width: "100%", marginBottom: 4 }}
            />

            <div className="kairo-divider" />

            {/* Layers (z-order) */}
            <div className="kairo-submenu-title" style={{ marginBottom: 6 }}>
              {t.elementBar.layers}
            </div>
            <div className="kairo-et-more-layers">
              <button
                type="button"
                className="kairo-et-btn"
                onClick={() => handleLayerOrder("back")}
                title={t.elementBar.sendToBack}
              >
                <ArrowDownToLine size={15} />
              </button>
              <button
                type="button"
                className="kairo-et-btn"
                onClick={() => handleLayerOrder("backward")}
                title={t.elementBar.sendBackward}
              >
                <ArrowDown size={15} />
              </button>
              <button
                type="button"
                className="kairo-et-btn"
                onClick={() => handleLayerOrder("forward")}
                title={t.elementBar.bringForward}
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                className="kairo-et-btn"
                onClick={() => handleLayerOrder("front")}
                title={t.elementBar.bringToFront}
              >
                <ArrowUpToLine size={15} />
              </button>
            </div>

            <div className="kairo-divider" />

            {/* Actions */}
            <div className="kairo-submenu-list">
              <button
                type="button"
                className="kairo-submenu-item"
                onClick={() => {
                  handleDuplicate();
                  setOpenPopover(null);
                }}
              >
                <Copy size={14} />
                <span>{t.elementBar.duplicate.replace(/\s*\(.*?\)\s*/, "")}</span>
                <span className="kairo-submenu-kbd">Ctrl+D</span>
              </button>

              {canGroup && (
                <button
                  type="button"
                  className="kairo-submenu-item"
                  onClick={() => {
                    handleGroup();
                    setOpenPopover(null);
                  }}
                >
                  <Group size={14} />
                  <span>{t.elementBar.group}</span>
                </button>
              )}

              {isGrouped && (
                <button
                  type="button"
                  className="kairo-submenu-item"
                  onClick={() => {
                    handleUngroup();
                    setOpenPopover(null);
                  }}
                >
                  <Ungroup size={14} />
                  <span>{t.elementBar.ungroup}</span>
                </button>
              )}

              <div className="kairo-divider" style={{ margin: "4px 2px" }} />

              <button
                type="button"
                className="kairo-submenu-item danger"
                onClick={() => {
                  handleDelete();
                  setOpenPopover(null);
                }}
              >
                <Trash2 size={14} />
                <span>{t.elementBar.delete}</span>
                <span className="kairo-submenu-kbd">Del</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
