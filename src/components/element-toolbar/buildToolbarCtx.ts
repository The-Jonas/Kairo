import React from "react";
import { CaptureUpdateAction, convertToExcalidrawElements, FONT_FAMILY } from "@excalidraw/excalidraw";
import {
  Circle,
  Diamond,
} from "lucide-react";
import { type AnyElement } from "./shared";
import { toggleEnterImage, type AEl } from "../../utils/arrowAnchors";

import type { ElementToolbarProps, ToolbarUi } from "./shared";

export function buildToolbarCtx(props: ElementToolbarProps, ui: ToolbarUi) {
  const { t, api, selectedIds, sceneTick, onStartCropImage, onAddCommentAt, onSyncRichTextLayers } = props;
  const { openPopover, setOpenPopover, naturalDims, setNaturalDims, replaceImgInputRef } = ui;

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

  const handleToggleEnterImage = () => {
    if (!primaryArrow) return;
    const next = toggleEnterImage(api.getSceneElements() as unknown as AEl[], primaryArrow.id);
    if (next) api.updateScene({ elements: next as never, captureUpdate: CaptureUpdateAction.IMMEDIATELY });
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

  const replaceImageWithDataUrl = (dataURL: string, mimeType = "image/png") => {
    if (!primaryImage) return;
    const newFileId = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    api.addFiles([
      {
        id: newFileId as never,
        dataURL: dataURL as never,
        mimeType: mimeType as never,
        created: Date.now(),
      },
    ]);
    const targetId = primaryImage.id;
    const origW = primaryImage.width;
    const origH = primaryImage.height;
    const cx = primaryImage.x + origW / 2;
    const cy = primaryImage.y + origH / 2;

    const img = new Image();
    img.onload = () => {
      const ratio = img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : origW / Math.max(1, origH);
      const nextW = origW;
      const nextH = Math.max(24, Math.round(nextW / Math.max(0.05, ratio)));
      updateTargetElements(new Set([targetId]), (el) => ({
        ...el,
        fileId: newFileId,
        width: nextW,
        height: nextH,
        x: cx - nextW / 2,
        y: cy - nextH / 2,
      }));
    };
    img.onerror = () => {
      updateTargetElements(new Set([targetId]), (el) => ({
        ...el,
        fileId: newFileId,
      }));
    };
    img.src = dataURL;
    setOpenPopover(null);
  };

  const replaceImageFromBlob = (blob: Blob) => {
    const reader = new FileReader();
    reader.onload = () => {
      replaceImageWithDataUrl(reader.result as string, blob.type || "image/png");
    };
    reader.readAsDataURL(blob);
  };

  const replaceImageFromExistingFileId = (fileId: string) => {
    if (!primaryImage) return;
    const existing = api.getFiles()[fileId];
    if (existing?.dataURL) {
      replaceImageWithDataUrl(existing.dataURL, existing.mimeType || "image/png");
      return;
    }
    updateTargetElements(new Set([primaryImage.id]), (el) => ({
      ...el,
      fileId,
    }));
    setOpenPopover(null);
  };

  const handleReplaceImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !primaryImage) return;
    replaceImageFromBlob(file);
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
  // Groupable unless everything selected already shares the same outermost group.
  const hasExtraRichTexts = (props.extraSelectedCount ?? 0) > 0;
  const canGroup =
    (selectedElements.length >= 2 &&
      new Set(selectedElements.map((el) => el.groupIds?.[el.groupIds.length - 1] ?? el.id)).size >
        1) ||
    (selectedElements.length >= 1 && hasExtraRichTexts);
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
    props.onGroupRichTexts?.(newGroupId);
  };

  const handleUngroup = () => {
    const oldGroupIds = Array.from(
      new Set(selectedElements.flatMap((el) => el.groupIds || []))
    );
    const allTargets = new Set([...selectedSet, ...textIdSet]);
    updateTargetElements(allTargets, (el) => ({
      ...el,
      groupIds: [],
    }));
    props.onUngroupRichTexts?.(oldGroupIds);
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
    onSyncRichTextLayers?.(direction, selectedIds);
  };

  return {
    t,
    api,
    selectedIds,
    onStartCropImage,
    onAddCommentAt,
    openPopover,
    setOpenPopover,
    naturalDims,
    setNaturalDims,
    replaceImgInputRef,
    allElements,
    selectedSet,
    selectedElements,
    textElements,
    shapeElements,
    fillableElements,
    arrowElements,
    imageElements,
    primaryText,
    primaryShape,
    primaryFillable,
    primaryArrow,
    primaryImage,
    primaryAny,
    isArrowOnly,
    updateTargetElements,
    textIdSet,
    shapeIdSet,
    fillableIdSet,
    arrowIdSet,
    arrowheadOptions,
    handleSetArrowhead,
    handleSwapArrowheads,
    handleLineCurveType,
    handleAddArrowLabel,
    handleToggleEnterImage,
    fontOptions,
    handleFontFamily,
    handleFontSize,
    handleToggleBold,
    handleApplyListStyle,
    handleLineHeight,
    handleToggleUppercase,
    applyBoxStyleToText,
    handleEditLink,
    handleDownloadImage,
    handleReplaceImageFile,
    replaceImageFromBlob,
    replaceImageWithDataUrl,
    replaceImageFromExistingFileId,
    handleFlipImageHorizontal,
    handleResetImageOriginalSize,
    handleOpenImageInfo,
    handleTextColor,
    handleTextAlign,
    handleStrokeColor,
    handleStrokeWidth,
    handleStrokeStyle,
    handleFillColor,
    handleConvertShape,
    handleOpacity,
    handleDelete,
    isLocked,
    canGroup,
    isGrouped,
    handleToggleLock,
    handleDuplicate,
    handleGroup,
    handleUngroup,
    handleLayerOrder,
  };
}

export type ToolbarCtx = NonNullable<ReturnType<typeof buildToolbarCtx>>;
