import React from "react";
import {
  Crop,
  Download,
  FlipHorizontal2,
  ImageUp,
  Info,
  Maximize2,
  MessageSquare,
} from "lucide-react";
import type { ToolbarCtx } from "./buildToolbarCtx";

export const ImageControls: React.FC<{ ctx: ToolbarCtx }> = ({ ctx }) => {
  const {
    t,
    api,
    onStartCropImage,
    onAddCommentAt,
    openPopover,
    naturalDims,
    replaceImgInputRef,
    primaryImage,
    handleDownloadImage,
    handleReplaceImageFile,
    handleFlipImageHorizontal,
    handleResetImageOriginalSize,
    handleOpenImageInfo,
  } = ctx;
  return (
    <>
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
    </>
  );
};
