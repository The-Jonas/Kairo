import type { KairoComment, KairoRichText } from "../types/kairo";
import {
  getCardData,
  getCardTitle,
  type CardCategory,
  type CardEl,
  type CardStatus,
} from "../components/investigation/cardModel";

export type SearchScope = "all" | "cards" | "notes" | "text" | "comments";

export interface BoardSearchResult {
  id: string;
  kind: "card" | "sticky" | "shape" | "frame" | "text" | "richText" | "comment";
  title: string;
  snippet: string;
  x: number;
  y: number;
  cardCategory?: CardCategory;
  cardStatus?: CardStatus;
  code?: string;
  tags?: string[];
}

interface SearchableEl extends CardEl {
  name?: string | null;
  customData?: {
    kairoNote?: string;
    tags?: { text: string; color: string }[];
    kairoCard?: CardEl["customData"] extends { kairoCard?: infer T } ? T : never;
    [k: string]: unknown;
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6])>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function searchBoard(params: {
  elements: readonly unknown[];
  richTexts: readonly KairoRichText[];
  comments: readonly KairoComment[];
  query: string;
  scope?: SearchScope;
  cardCategory?: CardCategory | "all";
  cardStatus?: CardStatus | "all";
  untitledLabel?: string;
}): BoardSearchResult[] {
  const {
    elements,
    richTexts,
    comments,
    query,
    scope = "all",
    cardCategory = "all",
    cardStatus = "all",
    untitledLabel = "Sem título",
  } = params;

  const q = query.trim().toLowerCase();
  const live = (elements as readonly SearchableEl[]).filter((e) => !e.isDeleted);
  const results: BoardSearchResult[] = [];

  const matches = (...fields: (string | undefined)[]) => {
    if (!q) return true;
    return fields.some((f) => f && f.toLowerCase().includes(q));
  };

  for (const el of live) {
    // Skip text elements bound to containers; they are indexed with their parent.
    if (el.type === "text" && el.containerId) continue;

    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const cardData = getCardData(el);

    if (cardData) {
      if (scope !== "all" && scope !== "cards") continue;
      if (cardCategory !== "all" && cardData.category !== cardCategory) continue;
      if (cardStatus !== "all" && cardData.status !== cardStatus) continue;
      const title = getCardTitle(el, live).trim();
      const tagStr = cardData.tags.join(" ");
      if (!matches(title, cardData.notes, cardData.code, tagStr, cardData.category, cardData.status)) {
        continue;
      }
      const snippetParts: string[] = [];
      if (cardData.code) snippetParts.push(cardData.code);
      if (cardData.tags.length > 0) snippetParts.push(cardData.tags.map((tg) => `#${tg}`).join(" "));
      if (cardData.notes.trim()) snippetParts.push(cardData.notes.trim().slice(0, 80));
      results.push({
        id: el.id,
        kind: "card",
        title: title || untitledLabel,
        snippet: snippetParts.join(" · "),
        x: cx,
        y: cy,
        cardCategory: cardData.category,
        cardStatus: cardData.status,
        code: cardData.code,
        tags: cardData.tags,
      });
      continue;
    }

    if (scope === "cards") continue;

    if (el.customData?.kairoNote === "sticky") {
      if (scope !== "all" && scope !== "notes") continue;
      const bound = live.find((t) => t.type === "text" && t.containerId === el.id);
      const text = bound?.text?.trim() ?? "";
      const noteTags = (el.customData.tags ?? []).map((tg) => tg.text);
      if (!matches(text, noteTags.join(" "))) continue;
      if (!q && !text && noteTags.length === 0) continue;
      results.push({
        id: el.id,
        kind: "sticky",
        title: text.split("\n")[0] || untitledLabel,
        snippet: noteTags.map((tg) => `#${tg}`).join(" "),
        x: cx,
        y: cy,
        tags: noteTags,
      });
      continue;
    }

    if (scope === "notes" || scope === "comments") continue;

    if (el.type === "frame") {
      const name = (el.name ?? "").trim();
      if (!name || !matches(name)) continue;
      results.push({
        id: el.id,
        kind: "frame",
        title: name,
        snippet: "",
        x: cx,
        y: cy,
      });
      continue;
    }

    if (el.type === "text") {
      const text = (el.text ?? "").trim();
      if (!text || !matches(text)) continue;
      results.push({
        id: el.id,
        kind: "text",
        title: text.split("\n")[0],
        snippet: text.includes("\n") ? text.split("\n").slice(1).join(" ").slice(0, 80) : "",
        x: cx,
        y: cy,
      });
      continue;
    }

    // Shapes or arrows that carry a bound text label
    const bound = live.find((t) => t.type === "text" && t.containerId === el.id);
    if (bound?.text?.trim()) {
      const text = bound.text.trim();
      if (!matches(text)) continue;
      results.push({
        id: el.id,
        kind: "shape",
        title: text.split("\n")[0],
        snippet: text.includes("\n") ? text.split("\n").slice(1).join(" ").slice(0, 80) : "",
        x: cx,
        y: cy,
      });
    }
  }

  if (scope === "all" || scope === "text") {
    for (const rt of richTexts) {
      const plain = stripHtml(rt.html);
      if (!plain || !matches(plain)) continue;
      results.push({
        id: rt.id,
        kind: "richText",
        title: plain.slice(0, 64),
        snippet: plain.length > 64 ? plain.slice(64, 140) : "",
        x: rt.x + rt.width / 2,
        y: rt.y + 24,
      });
    }
  }

  if (scope === "all" || scope === "comments") {
    for (const c of comments) {
      if (!matches(c.text, c.author)) continue;
      results.push({
        id: c.id,
        kind: "comment",
        title: c.text.slice(0, 72),
        snippet: c.author,
        x: c.x,
        y: c.y,
      });
    }
  }

  // Prioritize investigation cards first when browsing with an empty query
  results.sort((a, b) => {
    const rank = (k: BoardSearchResult["kind"]) => (k === "card" ? 0 : k === "sticky" ? 1 : 2);
    return rank(a.kind) - rank(b.kind);
  });

  return results;
}
