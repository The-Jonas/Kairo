import React, { useMemo, useRef, useState } from "react";
import { Camera, Image as ImageIcon, Search, Smile, Trash2, Upload } from "lucide-react";
import { EMOJI_GROUPS } from "../data/stickers/emojis";
import type { Language } from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";

const RECENT_EMOJIS_KEY = "kairo_recent_board_emojis_v1";

function loadRecentEmojis(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_EMOJIS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function saveRecentEmoji(emoji: string): string[] {
  const next = [emoji, ...loadRecentEmojis().filter((e) => e !== emoji)].slice(0, 12);
  try {
    localStorage.setItem(RECENT_EMOJIS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota
  }
  return next;
}

function resizeImageToIcon(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        // Center-crop square (object-fit: cover) so the board icon is never stretched
        const minSide = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - minSide) / 2;
        const sy = (img.naturalHeight - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => reject(new Error("Image load failed"));
      img.src = String(reader.result || "");
    };
    reader.onerror = () => reject(new Error("File read failed"));
    reader.readAsDataURL(file);
  });
}

interface BoardIconPickerProps {
  t: TranslationDictionary;
  language: Language;
  currentIcon?: string;
  onSelectIcon: (icon: string | undefined) => void;
  onStartCapture: () => void;
  onClose: () => void;
}

export const BoardIconPicker: React.FC<BoardIconPickerProps> = ({
  t,
  language,
  currentIcon,
  onSelectIcon,
  onStartCapture,
  onClose,
}) => {
  const [tab, setTab] = useState<"emoji" | "image">("emoji");
  const [query, setQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState(EMOJI_GROUPS[0].id);
  const [recent, setRecent] = useState<string[]>(() => loadRecentEmojis());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const langKey = language === "pt-BR" ? "pt" : "en";

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return EMOJI_GROUPS.filter((g) => g.id === activeGroup);
    }
    return EMOJI_GROUPS.filter(
      (g) =>
        g.name[langKey].toLowerCase().includes(q) ||
        g.kw.toLowerCase().includes(q)
    );
  }, [query, activeGroup, langKey]);

  const handlePickEmoji = (emoji: string) => {
    setRecent(saveRecentEmoji(emoji));
    onSelectIcon(emoji);
    onClose();
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await resizeImageToIcon(file);
      onSelectIcon(dataUrl);
      onClose();
    } catch {
      // Ignore invalid image
    }
  };

  return (
    <div
      className="kairo-icon-picker-pop"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="kairo-icon-picker-tabs">
        <button
          type="button"
          className={`kairo-icon-picker-tab ${tab === "emoji" ? "active" : ""}`}
          onClick={() => setTab("emoji")}
        >
          <Smile size={15} />
          <span>{t.menu.iconEmojiTab}</span>
        </button>
        <button
          type="button"
          className={`kairo-icon-picker-tab ${tab === "image" ? "active" : ""}`}
          onClick={() => setTab("image")}
        >
          <ImageIcon size={15} />
          <span>{t.menu.iconImageTab}</span>
        </button>
        {currentIcon && (
          <button
            type="button"
            className="kairo-icon-picker-remove"
            onClick={() => {
              onSelectIcon(undefined);
              onClose();
            }}
            title={t.menu.removeIcon}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>

      {tab === "emoji" ? (
        <>
          <div className="kairo-icon-search-row">
            <Search size={15} className="kairo-icon-search-ico" />
            <input
              type="text"
              className="kairo-icon-search-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.menu.searchEmoji}
              autoFocus
            />
          </div>

          {!query.trim() && (
            <div className="kairo-emoji-cat-bar">
              {EMOJI_GROUPS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`kairo-emoji-cat-btn ${activeGroup === g.id ? "active" : ""}`}
                  onClick={() => setActiveGroup(g.id)}
                  title={g.name[langKey]}
                >
                  {g.icon}
                </button>
              ))}
            </div>
          )}

          <div className="kairo-emoji-scroll">
            {!query.trim() && recent.length > 0 && (
              <div className="kairo-emoji-section">
                <div className="kairo-emoji-section-title">{t.menu.recentEmojis}</div>
                <div className="kairo-emoji-grid">
                  {recent.map((em) => (
                    <button
                      key={`rec-${em}`}
                      type="button"
                      className="kairo-emoji-cell"
                      onClick={() => handlePickEmoji(em)}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {filteredGroups.map((g) => (
              <div key={g.id} className="kairo-emoji-section">
                <div className="kairo-emoji-section-title">{g.name[langKey]}</div>
                <div className="kairo-emoji-grid">
                  {g.list.split(/\s+/).filter(Boolean).map((em, idx) => (
                    <button
                      key={`${g.id}-${idx}`}
                      type="button"
                      className="kairo-emoji-cell"
                      onClick={() => handlePickEmoji(em)}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="kairo-icon-image-panel">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={(e) => void handleUploadFile(e)}
          />
          <button
            type="button"
            className="kairo-icon-image-btn primary"
            onClick={() => {
              onClose();
              onStartCapture();
            }}
          >
            <Camera size={18} />
            <span>{t.menu.captureFromBoard}</span>
          </button>
          <button
            type="button"
            className="kairo-icon-image-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={18} />
            <span>{t.menu.uploadIcon}</span>
          </button>
        </div>
      )}
    </div>
  );
};
