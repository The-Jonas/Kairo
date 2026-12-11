import React, { useMemo, useRef, useState } from "react";
import { Clock, Search, X } from "lucide-react";
import { PACKS, STICKERS, STICKER_BY_ID, searchStickers, stickerDataUrl } from "../data/stickers";
import type { Sticker, StickerLang } from "../data/stickers";
import type { TranslationDictionary } from "../i18n/translations";

type Tab = "all" | "stickers" | "emojis";

interface Props {
  t: TranslationDictionary["stickers"];
  lang: StickerLang;
  onPick: (sticker: Sticker, origin: { x: number; y: number; size: number }) => void;
}

const EMOJI_GLYPH = 0.76; // share of the emoji image box taken by the glyph (see emoji art in data/stickers)
const RECENT_KEY = "kairo.recentStickers";
const BY_PACK = new Map<string, Sticker[]>();
STICKERS.forEach((s) => BY_PACK.set(s.pack, [...(BY_PACK.get(s.pack) ?? []), s]));

const loadRecent = (): string[] => {
  try {
    const ids = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(ids) ? ids.filter((id) => STICKER_BY_ID.has(id)) : [];
  } catch {
    return [];
  }
};

// Emoji thumbnails are plain text (fast for ~1300 of them); stickers are the real images.
const Thumb: React.FC<{ s: Sticker; lang: StickerLang; size?: number }> = ({ s, lang, size = 56 }) =>
  s.emoji ? (
    <span className="kairo-stk-emoji" style={{ fontSize: size * EMOJI_GLYPH }}>{s.emoji}</span>
  ) : (
    <img src={stickerDataUrl(s, lang)} width={size} height={size} alt="" draggable={false} loading="lazy" />
  );

export const StickerPanel: React.FC<Props> = ({ t, lang, onPick }) => {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [recent, setRecent] = useState(loadRecent);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inTab = (emoji: boolean) => (tab === "all" ? true : tab === "emojis" ? emoji : !emoji);

  const packs = useMemo(() => PACKS.filter((p) => inTab(!!p.emoji)), [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const results = useMemo(() => searchStickers(query).filter((s) => inTab(!!s.emoji)), [query, tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const recentList = recent.map((id) => STICKER_BY_ID.get(id)!).filter((s) => inTab(!!s.emoji));

  const cell = (s: Sticker) => (
    <button
      key={s.id}
      type="button"
      className={`kairo-stk-cell${s.emoji ? " emoji" : ""}`}
      title={s.name[lang]}
      aria-label={s.name[lang]}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const thumb = (e.currentTarget.firstElementChild as HTMLElement).getBoundingClientRect();
        const size = s.emoji ? thumb.height / EMOJI_GLYPH : thumb.width;
        onPick(s, { x: r.left + r.width / 2, y: r.top + r.height / 2, size });
        const next = [s.id, ...recent.filter((id) => id !== s.id)].slice(0, 21);
        setRecent(next);
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      }}
    >
      <Thumb s={s} lang={lang} size={s.emoji ? 50 : 72} />
    </button>
  );

  // Big 4-column grid for stickers, dense 7-column grid for emoji.
  const grids = (list: Sticker[]) => {
    const st = list.filter((s) => !s.emoji);
    const em = list.filter((s) => s.emoji);
    return (
      <>
        {st.length > 0 && <div className="kairo-stk-grid">{st.map(cell)}</div>}
        {em.length > 0 && <div className="kairo-stk-grid emoji">{em.map(cell)}</div>}
      </>
    );
  };

  const tabs: [Tab, string][] = [
    ["all", t.tabAll],
    ["stickers", t.tabStickers],
    ["emojis", t.tabEmojis],
  ];

  return (
    <div className="kairo-stk-panel" onMouseDown={(e) => e.stopPropagation()}>
      <div className="kairo-stk-search">
        <Search size={15} />
        <input
          autoFocus
          value={query}
          placeholder={t.search}
          aria-label={t.search}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button type="button" className="kairo-stk-clear" title="×" onClick={() => setQuery("")}>
            <X size={14} />
          </button>
        )}
      </div>
      <div className="kairo-stk-tabs" role="tablist">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {!query && (
        <div className="kairo-stk-packs" aria-label={t.packs}>
          {recentList.length > 0 && (
            <button
              type="button"
              title={t.recent}
              aria-label={t.recent}
              onClick={() =>
                scrollRef.current?.querySelector<HTMLElement>('[data-pack="recent"]')?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
            >
              <Clock size={20} />
            </button>
          )}
          {packs.map((p) => (
            <button
              key={p.id}
              type="button"
              title={p.name[lang]}
              aria-label={p.name[lang]}
              onClick={() =>
                scrollRef.current
                  ?.querySelector<HTMLElement>(`[data-pack="${p.id}"]`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
            >
              <Thumb s={STICKER_BY_ID.get(p.icon)!} lang={lang} size={30} />
            </button>
          ))}
        </div>
      )}
      <div className="kairo-stk-scroll" ref={scrollRef}>
        {query ? (
          results.length ? (
            grids(results)
          ) : (
            <div className="kairo-stk-empty">{t.empty}</div>
          )
        ) : (
          <>
            {recentList.length > 0 && (
              <section data-pack="recent">
                <h4>{t.recent}</h4>
                {grids(recentList)}
              </section>
            )}
            {packs.map((p) => (
              <section key={p.id} data-pack={p.id}>
                <h4>{p.name[lang]}</h4>
                {grids(BY_PACK.get(p.id) ?? [])}
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  );
};
