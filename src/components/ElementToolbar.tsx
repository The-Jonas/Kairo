import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FileSearch, FileText, Network, RotateCw } from "lucide-react";
import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import { buildToolbarCtx } from "./element-toolbar/buildToolbarCtx";
import { ArrowControls } from "./element-toolbar/ArrowControls";
import { ConvertShapeControls } from "./element-toolbar/ConvertShapeControls";
import { ImageControls } from "./element-toolbar/ImageControls";
import { MoreMenu } from "./element-toolbar/MoreMenu";
import { ShapeStrokeControls } from "./element-toolbar/ShapeStrokeControls";
import { TextControls } from "./element-toolbar/TextControls";
import { NoteControls } from "./notes/NoteControls";
import { getNoteSelection, type NoteEl } from "./notes/noteModel";
import { convertElementToCard, isInvestigationCard } from "./investigation/cardModel";
import { hasConnections, type GraphEl } from "../utils/connectionGraph";
import { radToDegNormalized } from "../utils/rotation";
import {
  computeFloatingBarPosition,
  getElementsScreenBox,
} from "../utils/floatingBarPosition";
import type { ElementToolbarProps, OpenPopover } from "./element-toolbar/shared";

export const ElementToolbar: React.FC<ElementToolbarProps> = (props) => {
  const { selectedIds, toolbarAtTop, viewport } = props;
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const replaceImgInputRef = useRef<HTMLInputElement>(null);
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number } | null>(null);
  const [barSize, setBarSize] = useState<{ w: number; h: number }>({ w: 360, h: 46 });

  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (w > 0 && h > 0 && (Math.abs(w - barSize.w) > 2 || Math.abs(h - barSize.h) > 2)) {
      setBarSize({ w, h });
    }
  });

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

  void props.sceneTick;
  const liveEls = props.api ? (props.api.getSceneElements() as unknown as (NoteEl & GraphEl)[]) : [];
  const appState = props.api?.getAppState();
  const offsetLeft = appState?.offsetLeft ?? 0;
  const offsetTop = appState?.offsetTop ?? 0;

  const getBarPos = (targets: readonly NoteEl[]) => {
    const box = getElementsScreenBox(targets, viewport, offsetLeft, offsetTop);
    if (!box) return null;
    return computeFloatingBarPosition(box, barSize.w, barSize.h, toolbarAtTop);
  };

  const noteSel = props.api
    ? getNoteSelection(liveEls, selectedIds)
    : null;
  if (props.api && noteSel) {
    const primaryNote = noteSel.targets[0];
    const noteHasConn = Boolean(primaryNote && hasConnections(liveEls, primaryNote.id));
    const pos = getBarPos(noteSel.targets);
    return (
      <div
        ref={barRef}
        className={`kairo-element-toolbar ${toolbarAtTop ? "below-top-dock" : ""} ${pos?.openPopoversUp ? "popovers-up" : ""}`}
        style={pos ? { left: pos.left, top: pos.top, transform: "none" } : undefined}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <NoteControls t={props.t} api={props.api} kind={noteSel.kind} targets={noteSel.targets} onAddComment={props.onAddCommentAt ?? (() => {})} />
        {noteHasConn && props.onFocusConnections && primaryNote && (
          <>
            <div className="kairo-et-sep" />
            <button
              type="button"
              className={`kairo-et-btn ${props.focusActive ? "active" : ""}`}
              onClick={() => props.onFocusConnections?.(primaryNote.id)}
              title={props.t.investigation.focusConnections}
            >
              <Network size={15} />
            </button>
          </>
        )}
      </div>
    );
  }

  const ctx = buildToolbarCtx(props, {
    openPopover,
    setOpenPopover,
    naturalDims,
    setNaturalDims,
    replaceImgInputRef,
  });
  if (!ctx) return null;

  const primary = ctx.primaryAny;
  const primaryIsCard = isInvestigationCard(primary);
  const canConvertToCard =
    ctx.selectedElements.length === 1 &&
    !primaryIsCard &&
    (primary.type === "rectangle" || primary.type === "ellipse" || primary.type === "diamond");
  const primaryHasConn = Boolean(props.api && hasConnections(liveEls, primary.id));
  const primaryAngleDeg = radToDegNormalized(primary.angle ?? 0);
  const handleResetAngle = () => {
    if (!props.api) return;
    const targetIds = new Set(ctx.selectedElements.map((e) => e.id));
    const next = ctx.allElements.map((el) =>
      targetIds.has(el.id) || (el.containerId && targetIds.has(el.containerId))
        ? {
            ...el,
            angle: 0,
            version: (el.version || 0) + 1,
            versionNonce: Math.floor(Math.random() * 2_000_000_000),
            updated: Date.now(),
          }
        : el
    );
    props.api.updateScene({
      elements: next as never,
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  const distinctTypes = new Set(ctx.selectedElements.map((e) => e.type));
  const totalSelectedCount = ctx.selectedElements.length + (props.extraSelectedCount ?? 0);
  const isMixedMulti =
    (ctx.selectedElements.length > 1 && distinctTypes.size > 1) ||
    (props.extraSelectedCount ?? 0) > 0;

  const pos = getBarPos(ctx.selectedElements as unknown as NoteEl[]);

  return (
    <div
      ref={barRef}
      className={`kairo-element-toolbar ${toolbarAtTop ? "below-top-dock" : ""} ${pos?.openPopoversUp ? "popovers-up" : ""}`}
      style={pos ? { left: pos.left, top: pos.top, transform: "none" } : undefined}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {isMixedMulti ? (
        <>
          <span className="kairo-et-multi-badge">{totalSelectedCount}</span>
          <div className="kairo-et-sep" />
          <MoreMenu ctx={ctx} />
        </>
      ) : (
        <>
          {primaryIsCard && props.onOpenCardDetails && (
            <>
              <button
                type="button"
                className="kairo-et-btn kairo-et-card-btn"
                onClick={() => props.onOpenCardDetails?.(primary.id)}
                title={props.t.investigation.openDetails}
              >
                <FileText size={15} />
                <span>{props.t.investigation.detailsBtn}</span>
              </button>
              <div className="kairo-et-sep" />
            </>
          )}

          {canConvertToCard && props.api && props.onOpenCardDetails && (
            <>
              <button
                type="button"
                className="kairo-et-btn"
                onClick={() => {
                  convertElementToCard(props.api!, primary.id);
                  props.onOpenCardDetails?.(primary.id);
                }}
                title={props.t.investigation.convertToCard}
              >
                <FileSearch size={15} />
              </button>
              <div className="kairo-et-sep" />
            </>
          )}

          {primaryHasConn && props.onFocusConnections && (
            <>
              <button
                type="button"
                className={`kairo-et-btn ${props.focusActive ? "active" : ""}`}
                onClick={() => props.onFocusConnections?.(primary.id)}
                title={props.t.investigation.focusConnections}
              >
                <Network size={15} />
              </button>
              <div className="kairo-et-sep" />
            </>
          )}

          <ImageControls ctx={ctx} />
          <ArrowControls ctx={ctx} />
          <ConvertShapeControls ctx={ctx} />
          <TextControls ctx={ctx} />
          <ShapeStrokeControls ctx={ctx} />

          {primaryAngleDeg !== 0 && (
            <>
              <div className="kairo-et-sep" />
              <button
                type="button"
                className="kairo-et-btn kairo-et-angle-reset"
                onClick={handleResetAngle}
                title="0°"
              >
                <RotateCw size={13} />
                <span>{primaryAngleDeg}°</span>
              </button>
            </>
          )}

          <div className="kairo-et-sep" />

          <MoreMenu ctx={ctx} />
        </>
      )}
    </div>
  );
};
