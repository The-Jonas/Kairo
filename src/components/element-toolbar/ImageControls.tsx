import React, { useEffect, useState } from "react";
import {
  Crop,
  Download,
  FlipHorizontal2,
  Image as ImageIcon,
  ImageUp,
  Info,
  Link2,
  Loader2,
  Maximize2,
  MessageSquare,
  Presentation,
} from "lucide-react";
import type { ToolbarCtx } from "./buildToolbarCtx";

export const ImageControls: React.FC<{ ctx: ToolbarCtx }> = ({ ctx }) => {
  const {
    t,
    api,
    allElements,
    onStartCropImage,
    onAddCommentAt,
    openPopover,
    setOpenPopover,
    naturalDims,
    replaceImgInputRef,
    primaryImage,
    handleDownloadImage,
    handleReplaceImageFile,
    replaceImageFromBlob,
    replaceImageFromExistingFileId,
    handleFlipImageHorizontal,
    handleResetImageOriginalSize,
    handleOpenImageInfo,
  } = ctx;

  const [isDragOver, setIsDragOver] = useState(false);
  const [replaceSubMode, setReplaceSubMode] = useState<"none" | "board" | "url">("none");
  const [urlInput, setUrlInput] = useState("");
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  const isReplaceOpen = openPopover === "imageReplace";

  // Reset sub-state whenever the popover closes
  useEffect(() => {
    if (!isReplaceOpen) {
      setIsDragOver(false);
      setReplaceSubMode("none");
      setUrlInput("");
      setUrlLoading(false);
      setUrlError(null);
    }
  }, [isReplaceOpen]);

  // Capture-phase Ctrl+V paste handler while Replace Image popover is open
  useEffect(() => {
    if (!isReplaceOpen || !primaryImage) return;
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith("image/")) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            e.stopPropagation();
            replaceImageFromBlob(blob);
            setOpenPopover(null);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste, true);
    return () => window.removeEventListener("paste", onPaste, true);
  }, [isReplaceOpen, primaryImage, replaceImageFromBlob, setOpenPopover]);

  const handleLoadFromUrl = async (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return;
    setUrlLoading(true);
    setUrlError(null);
    try {
      const res = await fetch(trimmed);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      if (!blob.type.startsWith("image/")) {
        throw new Error("Not an image");
      }
      replaceImageFromBlob(blob);
      setOpenPopover(null);
    } catch {
      setUrlError(t.imageTools.replaceUrlError);
    } finally {
      setUrlLoading(false);
    }
  };

  const handleDropZoneDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      const imgFile = Array.from(files).find((f) => f.type.startsWith("image/"));
      if (imgFile) {
        replaceImageFromBlob(imgFile);
        setOpenPopover(null);
        return;
      }
    }
    const uri = e.dataTransfer?.getData("text/uri-list") || e.dataTransfer?.getData("text/plain");
    if (uri && /^https?:\/\//i.test(uri.trim())) {
      setReplaceSubMode("url");
      setUrlInput(uri.trim());
      void handleLoadFromUrl(uri.trim());
    }
  };

  // Unique board images available for "Replace from board"
  const boardImages = React.useMemo(() => {
    if (!isReplaceOpen || !primaryImage) return [];
    const filesMap = api.getFiles();
    const seenFileIds = new Set<string>();
    const list: Array<{ id: string; fileId: string; dataURL: string }> = [];
    for (const el of allElements) {
      if (el.isDeleted || el.type !== "image" || el.id === primaryImage.id || !el.fileId) {
        continue;
      }
      const cd = (el as { customData?: { kairoNote?: string } }).customData;
      if (cd?.kairoNote) continue;
      if (seenFileIds.has(el.fileId)) continue;
      const f = filesMap[el.fileId];
      if (!f?.dataURL) continue;
      seenFileIds.add(el.fileId);
      list.push({ id: el.id, fileId: el.fileId, dataURL: f.dataURL });
    }
    return list;
  }, [isReplaceOpen, primaryImage, allElements, api]);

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
            onChange={(e) => {
              handleReplaceImageFile(e);
              setOpenPopover(null);
            }}
          />
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${isReplaceOpen ? "active" : ""}`}
              onClick={() => setOpenPopover(isReplaceOpen ? null : "imageReplace")}
              title={t.imageTools.replace}
            >
              <ImageUp size={15} />
            </button>
            {isReplaceOpen && (
              <div
                className="kairo-et-popover kairo-img-replace-pop"
                onMouseDown={(e) => e.stopPropagation()}
              >
                <div
                  className={`kairo-img-dropzone ${isDragOver ? "drag-over" : ""}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!isDragOver) setIsDragOver(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragOver(false);
                  }}
                  onDrop={handleDropZoneDrop}
                  onClick={() => replaceImgInputRef.current?.click()}
                >
                  <ImageIcon size={22} className="kairo-img-dropzone-icon" />
                  <div className="kairo-img-dropzone-text">
                    {t.imageTools.replaceDropPrefix}{" "}
                    <span className="kairo-img-dropzone-link">
                      {t.imageTools.replaceSelectFile}
                    </span>
                  </div>
                  <div className="kairo-img-dropzone-hint">
                    {t.imageTools.replacePasteHint}
                  </div>
                </div>

                <div className="kairo-img-replace-actions">
                  <button
                    type="button"
                    className={`kairo-img-replace-action ${replaceSubMode === "board" ? "active" : ""}`}
                    onClick={() =>
                      setReplaceSubMode(replaceSubMode === "board" ? "none" : "board")
                    }
                  >
                    <Presentation size={16} />
                    <span>{t.imageTools.replaceFromBoard}</span>
                  </button>

                  {replaceSubMode === "board" && (
                    <div className="kairo-img-replace-subpanel">
                      {boardImages.length === 0 ? (
                        <div className="kairo-img-replace-empty">
                          {t.imageTools.replaceNoBoardImages}
                        </div>
                      ) : (
                        <div className="kairo-img-board-grid">
                          {boardImages.map((img) => (
                            <button
                              key={img.id}
                              type="button"
                              className="kairo-img-board-thumb"
                              onClick={() => {
                                replaceImageFromExistingFileId(img.fileId);
                                setOpenPopover(null);
                              }}
                            >
                              <img src={img.dataURL} alt="" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    className={`kairo-img-replace-action ${replaceSubMode === "url" ? "active" : ""}`}
                    onClick={() => {
                      setUrlError(null);
                      setReplaceSubMode(replaceSubMode === "url" ? "none" : "url");
                    }}
                  >
                    <Link2 size={16} />
                    <span>{t.imageTools.replaceFromUrl}</span>
                  </button>

                  {replaceSubMode === "url" && (
                    <form
                      className="kairo-img-replace-subpanel"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleLoadFromUrl(urlInput);
                      }}
                    >
                      <div className="kairo-img-url-row">
                        <input
                          type="url"
                          className="kairo-img-url-input"
                          placeholder={t.imageTools.replaceUrlPlaceholder}
                          value={urlInput}
                          onChange={(e) => {
                            setUrlInput(e.target.value);
                            if (urlError) setUrlError(null);
                          }}
                          autoFocus
                          required
                        />
                        <button
                          type="submit"
                          className="kairo-img-url-submit"
                          disabled={urlLoading || !urlInput.trim()}
                        >
                          {urlLoading ? (
                            <Loader2 size={14} className="kairo-spin" />
                          ) : (
                            t.imageTools.replaceUrlApply
                          )}
                        </button>
                      </div>
                      {urlError && <div className="kairo-img-url-error">{urlError}</div>}
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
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
