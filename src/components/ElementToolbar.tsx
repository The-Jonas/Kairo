import React, { useEffect, useRef, useState } from "react";
import { buildToolbarCtx } from "./element-toolbar/buildToolbarCtx";
import { ArrowControls } from "./element-toolbar/ArrowControls";
import { ConvertShapeControls } from "./element-toolbar/ConvertShapeControls";
import { ImageControls } from "./element-toolbar/ImageControls";
import { MoreMenu } from "./element-toolbar/MoreMenu";
import { ShapeStrokeControls } from "./element-toolbar/ShapeStrokeControls";
import { TextControls } from "./element-toolbar/TextControls";
import { NoteControls } from "./notes/NoteControls";
import { getNoteSelection, type NoteEl } from "./notes/noteModel";
import type { ElementToolbarProps, OpenPopover } from "./element-toolbar/shared";

export const ElementToolbar: React.FC<ElementToolbarProps> = (props) => {
  const { selectedIds, toolbarAtTop } = props;
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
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

  void props.sceneTick;
  const noteSel = props.api
    ? getNoteSelection(props.api.getSceneElements() as unknown as NoteEl[], selectedIds)
    : null;
  if (props.api && noteSel) {
    return (
      <div
        ref={barRef}
        className={`kairo-element-toolbar ${toolbarAtTop ? "below-top-dock" : ""}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <NoteControls t={props.t} api={props.api} kind={noteSel.kind} targets={noteSel.targets} onAddComment={props.onAddCommentAt ?? (() => {})} />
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

  return (
    <div
      ref={barRef}
      className={`kairo-element-toolbar ${toolbarAtTop ? "below-top-dock" : ""}`}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <ImageControls ctx={ctx} />
      <ArrowControls ctx={ctx} />
      <ConvertShapeControls ctx={ctx} />
      <TextControls ctx={ctx} />
      <ShapeStrokeControls ctx={ctx} />

      <div className="kairo-et-sep" />

      <MoreMenu ctx={ctx} />
    </div>
  );
};
