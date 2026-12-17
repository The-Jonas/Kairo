import { CaptureUpdateAction, convertToExcalidrawElements, FONT_FAMILY } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

export type CardCategory = "clue" | "theory" | "room" | "code" | "suspect" | "item";
export type CardStatus = "open" | "investigating" | "confirmed" | "discarded";

export interface KairoCardData {
  category: CardCategory;
  status: CardStatus;
  tags: string[];
  code: string;
  notes: string;
  spoiler?: boolean;
}

export interface CardEl {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDeleted?: boolean;
  locked?: boolean;
  strokeColor?: string;
  backgroundColor?: string;
  text?: string;
  originalText?: string;
  containerId?: string | null;
  boundElements?: readonly { id: string; type: string }[] | null;
  version: number;
  versionNonce: number;
  updated?: number;
  customData?: { kairoCard?: KairoCardData; [k: string]: unknown };
}

export const CARD_CATEGORIES: readonly CardCategory[] = [
  "clue",
  "theory",
  "room",
  "code",
  "suspect",
  "item",
];

export const CARD_STATUSES: readonly CardStatus[] = [
  "open",
  "investigating",
  "confirmed",
  "discarded",
];

export const CARD_CATEGORY_META: Record<
  CardCategory,
  { accent: string; bg: string; badgeBg: string; emoji: string }
> = {
  clue: { accent: "#d97706", bg: "#fffbeb", badgeBg: "#fef3c7", emoji: "🔍" },
  theory: { accent: "#7c3aed", bg: "#f5f3ff", badgeBg: "#ede9fe", emoji: "💡" },
  room: { accent: "#0284c7", bg: "#f0f9ff", badgeBg: "#e0f2fe", emoji: "🚪" },
  code: { accent: "#db2777", bg: "#fdf2f8", badgeBg: "#fce7f3", emoji: "🔐" },
  suspect: { accent: "#dc2626", bg: "#fef2f2", badgeBg: "#fee2e2", emoji: "👤" },
  item: { accent: "#059669", bg: "#ecfdf5", badgeBg: "#d1fae5", emoji: "🗝️" },
};

export const CARD_STATUS_META: Record<CardStatus, { color: string; bg: string }> = {
  open: { color: "#475569", bg: "#f1f5f9" },
  investigating: { color: "#b45309", bg: "#fef3c7" },
  confirmed: { color: "#047857", bg: "#d1fae5" },
  discarded: { color: "#b91c1c", bg: "#fee2e2" },
};

export function isInvestigationCard(el: { customData?: Record<string, unknown> } | null | undefined): boolean {
  return Boolean(el?.customData && typeof el.customData === "object" && "kairoCard" in el.customData && el.customData.kairoCard);
}

export function getCardData(el: CardEl | null | undefined): KairoCardData | null {
  const raw = el?.customData?.kairoCard;
  if (!raw || typeof raw !== "object") return null;
  return {
    category: CARD_CATEGORIES.includes(raw.category) ? raw.category : "clue",
    status: CARD_STATUSES.includes(raw.status) ? raw.status : "open",
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t): t is string => typeof t === "string") : [],
    code: typeof raw.code === "string" ? raw.code : "",
    notes: typeof raw.notes === "string" ? raw.notes : "",
    spoiler: Boolean(raw.spoiler),
  };
}

export function getCardTitle(card: CardEl, allElements: readonly CardEl[]): string {
  const bound = allElements.find((e) => !e.isDeleted && e.type === "text" && e.containerId === card.id);
  return bound?.text ?? "";
}

export function createInvestigationCardElements(
  x: number,
  y: number,
  options: {
    id?: string;
    title: string;
    category?: CardCategory;
    status?: CardStatus;
    tags?: string[];
    code?: string;
    notes?: string;
    spoiler?: boolean;
    width?: number;
    height?: number;
  }
) {
  const category = options.category ?? "clue";
  const meta = CARD_CATEGORY_META[category];
  const width = options.width ?? 250;
  const height = options.height ?? 132;
  const cardData: KairoCardData = {
    category,
    status: options.status ?? "open",
    tags: options.tags ?? [],
    code: options.code ?? "",
    notes: options.notes ?? "",
    spoiler: options.spoiler ?? false,
  };

  return convertToExcalidrawElements([
    {
      ...(options.id ? { id: options.id } : {}),
      type: "rectangle",
      x: x - width / 2,
      y: y - height / 2,
      width,
      height,
      backgroundColor: meta.bg,
      strokeColor: meta.accent,
      strokeWidth: 2,
      fillStyle: "solid",
      roughness: 0,
      roundness: { type: 3 },
      customData: { kairoCard: cardData },
      label: {
        text: options.title,
        fontSize: 16,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: "#0f172a",
      },
    } as never,
  ]);
}

export function updateCardOnScene(
  api: ExcalidrawImperativeAPI,
  cardId: string,
  patch: Partial<KairoCardData> & { title?: string }
) {
  const all = api.getSceneElements() as unknown as CardEl[];
  const card = all.find((e) => !e.isDeleted && e.id === cardId);
  if (!card) return;

  const prev = getCardData(card) ?? {
    category: "clue" as CardCategory,
    status: "open" as CardStatus,
    tags: [],
    code: "",
    notes: "",
    spoiler: false,
  };
  const nextData: KairoCardData = {
    ...prev,
    ...(patch.category !== undefined ? { category: patch.category } : {}),
    ...(patch.status !== undefined ? { status: patch.status } : {}),
    ...(patch.tags !== undefined ? { tags: patch.tags } : {}),
    ...(patch.code !== undefined ? { code: patch.code } : {}),
    ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
    ...(patch.spoiler !== undefined ? { spoiler: patch.spoiler } : {}),
  };

  const prevMeta = CARD_CATEGORY_META[prev.category];
  const nextMeta = CARD_CATEGORY_META[nextData.category];
  const categoryChanged = patch.category !== undefined && patch.category !== prev.category;
  const keepCustomBg =
    card.backgroundColor &&
    card.backgroundColor !== prevMeta.bg &&
    !Object.values(CARD_CATEGORY_META).some((m) => m.bg === card.backgroundColor);

  const boundText = all.find((e) => !e.isDeleted && e.type === "text" && e.containerId === cardId);
  const bump = () => Math.floor(Math.random() * 2_000_000_000);

  let nextElements: CardEl[] = all.map((el) => {
    if (el.id === cardId) {
      return {
        ...el,
        ...(categoryChanged
          ? {
              strokeColor: nextMeta.accent,
              ...(keepCustomBg ? {} : { backgroundColor: nextMeta.bg }),
            }
          : {}),
        customData: { ...(el.customData ?? {}), kairoCard: nextData },
        version: (el.version ?? 0) + 1,
        versionNonce: bump(),
        updated: Date.now(),
      };
    }
    if (patch.title !== undefined && boundText && el.id === boundText.id) {
      return {
        ...el,
        text: patch.title,
        originalText: patch.title,
        version: (el.version ?? 0) + 1,
        versionNonce: bump(),
        updated: Date.now(),
      };
    }
    return el;
  });

  // If the card had no bound text element yet and a title was supplied, create one bound to the card.
  if (patch.title !== undefined && !boundText && patch.title.trim()) {
    const [createdText] = convertToExcalidrawElements([
      {
        type: "text",
        x: card.x + 16,
        y: card.y + card.height / 2 - 12,
        text: patch.title,
        fontSize: 16,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: "#0f172a",
      } as never,
    ]) as unknown as CardEl[];
    const bound = { ...createdText, containerId: cardId };
    nextElements = nextElements.map((el) =>
      el.id === cardId
        ? {
            ...el,
            boundElements: [...(el.boundElements ?? []), { id: bound.id, type: "text" }],
          }
        : el
    );
    nextElements.push(bound);
  }

  api.updateScene({
    elements: nextElements as never,
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
}

export function convertElementToCard(
  api: ExcalidrawImperativeAPI,
  elementId: string,
  category: CardCategory = "clue"
) {
  const all = api.getSceneElements() as unknown as CardEl[];
  const target = all.find((e) => !e.isDeleted && e.id === elementId);
  if (!target || isInvestigationCard(target)) return;
  const meta = CARD_CATEGORY_META[category];
  const cardData: KairoCardData = {
    category,
    status: "open",
    tags: [],
    code: "",
    notes: "",
    spoiler: false,
  };
  const next = all.map((el) =>
    el.id === elementId
      ? {
          ...el,
          strokeColor: meta.accent,
          strokeWidth: 2,
          customData: { ...(el.customData ?? {}), kairoCard: cardData },
          version: (el.version ?? 0) + 1,
          versionNonce: Math.floor(Math.random() * 2_000_000_000),
          updated: Date.now(),
        }
      : el
  );
  api.updateScene({
    elements: next as never,
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
}
