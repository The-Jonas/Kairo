import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { Language } from "../types/kairo";
import {
  createInvestigationCardElements,
  type CardCategory,
  type CardStatus,
} from "../components/investigation/cardModel";

export interface TemplateDefinition {
  id: string;
  category: "investigation" | "agile" | "design" | "strategy" | "planning";
  name: Record<Language, string>;
  description: Record<Language, string>;
  accent: string;
  build: (originX: number, originY: number, lang: Language) => unknown[];
}

export type BlockType =
  | "clueCard"
  | "roomGrid"
  | "kanban"
  | "table"
  | "timeline"
  | "matrix"
  | "prototype"
  | "webWireframe"
  | "screenFlow"
  | "mindmap"
  | "retrospective"
  | "document"
  | "slides"
  | "diagram";

export function getViewportCenter(api: ExcalidrawImperativeAPI): { x: number; y: number } {
  const appState = api.getAppState();
  const zoom = appState.zoom?.value || 1;
  const centerX = -appState.scrollX + appState.width / (2 * zoom);
  const centerY = -appState.scrollY + appState.height / (2 * zoom);
  return { x: centerX, y: centerY };
}

export function createFramePresetElement(
  x: number,
  y: number,
  width: number,
  height: number,
  name: string
) {
  return convertToExcalidrawElements([
    {
      type: "frame",
      x: x - width / 2,
      y: y - height / 2,
      width,
      height,
      name,
      children: [],
    } as never,
  ]);
}

export function createStickerElement(x: number, y: number, emoji: string, fontSize = 56) {
  return convertToExcalidrawElements([
    {
      type: "text",
      x: x - fontSize / 2,
      y: y - fontSize / 2,
      text: emoji,
      fontSize,
    } as never,
  ]);
}

export function createStickerImageElement(x: number, y: number, size: number, fileId: string) {
  return convertToExcalidrawElements([
    {
      type: "image",
      x: x - size / 2,
      y: y - size / 2,
      width: size,
      height: size,
      fileId,
      status: "saved",
      customData: { kairoSticker: true },
    } as never,
  ]);
}

export function buildBlockElements(
  blockType: BlockType,
  originX: number,
  originY: number,
  lang: Language
) {
  const isPt = lang === "pt-BR";
  switch (blockType) {
    case "clueCard": {
      return createInvestigationCardElements(originX, originY, {
        title: isPt ? "Nova Pista" : "New Clue",
        category: "clue",
        status: "open",
        tags: [isPt ? "pista" : "clue"],
      });
    }

    case "roomGrid": {
      const size = 3;
      const cell = 136;
      const gap = 10;
      const cols = ["A", "B", "C"];
      const startX = originX - (size * (cell + gap)) / 2;
      const startY = originY - (size * (cell + gap)) / 2;
      const items: unknown[] = [];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const rank = size - r;
          const isStart = r === size - 1 && c === 1;
          items.push({
            type: "rectangle",
            x: startX + c * (cell + gap),
            y: startY + r * (cell + gap),
            width: cell,
            height: cell,
            backgroundColor: isStart ? "#dbeafe" : "#f8fafc",
            strokeColor: isStart ? "#2563eb" : "#64748b",
            strokeWidth: isStart ? 2 : 1.5,
            fillStyle: "solid",
            roughness: 0,
            roundness: { type: 3 },
            label: {
              text: isStart
                ? `${cols[c]}${rank}\n${isPt ? "Entrada" : "Entrance"}`
                : `${cols[c]}${rank}`,
              fontSize: 15,
              strokeColor: "#0f172a",
            },
          });
        }
      }
      return convertToExcalidrawElements(items as never);
    }

    case "kanban": {
      const cols = isPt
        ? ["A Fazer", "Em Progresso", "Concluído"]
        : ["To Do", "In Progress", "Done"];
      const colors = ["#fef3c7", "#dbeafe", "#dcfce7"];
      const items: unknown[] = [];
      cols.forEach((title, i) => {
        const cx = originX - 360 + i * 260;
        items.push({
          type: "rectangle",
          x: cx,
          y: originY - 220,
          width: 240,
          height: 440,
          backgroundColor: "#ffffff",
          strokeColor: "#cbd5e1",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
        });
        items.push({
          type: "rectangle",
          x: cx + 12,
          y: originY - 208,
          width: 216,
          height: 44,
          backgroundColor: colors[i],
          strokeColor: "#94a3b8",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: title, fontSize: 16, strokeColor: "#0f172a" },
        });
        items.push({
          type: "rectangle",
          x: cx + 16,
          y: originY - 148,
          width: 208,
          height: 82,
          backgroundColor: "#f8fafc",
          strokeColor: "#cbd5e1",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: {
            text: isPt ? `Tarefa ${i + 1}` : `Task ${i + 1}`,
            fontSize: 15,
            strokeColor: "#334155",
          },
        });
      });
      return convertToExcalidrawElements(items as never);
    }

    case "table": {
      const rows = 3;
      const cols = 3;
      const cellW = 180;
      const cellH = 56;
      const startX = originX - (cols * cellW) / 2;
      const startY = originY - (rows * cellH) / 2;
      const items: unknown[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isHeader = r === 0;
          items.push({
            type: "rectangle",
            x: startX + c * cellW,
            y: startY + r * cellH,
            width: cellW,
            height: cellH,
            backgroundColor: isHeader ? "#e0e7ff" : "#ffffff",
            strokeColor: "#64748b",
            fillStyle: "solid",
            roughness: 0,
            label: {
              text: isHeader
                ? `${isPt ? "Coluna" : "Column"} ${c + 1}`
                : `${isPt ? "Item" : "Cell"} ${r}.${c + 1}`,
              fontSize: 15,
              strokeColor: "#0f172a",
            },
          });
        }
      }
      return convertToExcalidrawElements(items as never);
    }

    case "timeline": {
      const steps = isPt
        ? ["Fase 1\nDescoberta", "Fase 2\nProtótipo", "Fase 3\nDesenvolvimento", "Fase 4\nLançamento"]
        : ["Phase 1\nDiscovery", "Phase 2\nPrototype", "Phase 3\nBuild", "Phase 4\nLaunch"];
      const startX = originX - 420;
      const items: unknown[] = [
        {
          type: "arrow",
          x: startX,
          y: originY,
          width: 840,
          height: 0,
          strokeColor: "#3b82f6",
          strokeWidth: 3,
          roughness: 0,
        },
      ];
      steps.forEach((label, idx) => {
        const x = startX + idx * 240;
        const above = idx % 2 === 0;
        items.push({
          type: "ellipse",
          x: x + 20,
          y: originY - 14,
          width: 28,
          height: 28,
          backgroundColor: "#3b82f6",
          strokeColor: "#1d4ed8",
          fillStyle: "solid",
          roughness: 0,
        });
        items.push({
          type: "rectangle",
          x: x - 45,
          y: above ? originY - 120 : originY + 36,
          width: 160,
          height: 76,
          backgroundColor: "#eff6ff",
          strokeColor: "#60a5fa",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: label, fontSize: 14, strokeColor: "#1e3a8a" },
        });
      });
      return convertToExcalidrawElements(items as never);
    }

    case "matrix": {
      const size = 240;
      const labels = isPt
        ? [
            { text: "Alto Impacto\nBaixo Esforço", bg: "#dcfce7", dx: -size, dy: -size },
            { text: "Alto Impacto\nAlto Esforço", bg: "#dbeafe", dx: 0, dy: -size },
            { text: "Baixo Impacto\nBaixo Esforço", bg: "#fef9c3", dx: -size, dy: 0 },
            { text: "Baixo Impacto\nAlto Esforço", bg: "#fee2e2", dx: 0, dy: 0 },
          ]
        : [
            { text: "High Impact\nLow Effort", bg: "#dcfce7", dx: -size, dy: -size },
            { text: "High Impact\nHigh Effort", bg: "#dbeafe", dx: 0, dy: -size },
            { text: "Low Impact\nLow Effort", bg: "#fef9c3", dx: -size, dy: 0 },
            { text: "Low Impact\nHigh Effort", bg: "#fee2e2", dx: 0, dy: 0 },
          ];
      return convertToExcalidrawElements(
        labels.map((q) => ({
          type: "rectangle",
          x: originX + q.dx,
          y: originY + q.dy,
          width: size,
          height: size,
          backgroundColor: q.bg,
          strokeColor: "#64748b",
          fillStyle: "solid",
          roughness: 0,
          label: { text: q.text, fontSize: 16, strokeColor: "#0f172a" },
        })) as never
      );
    }

    case "prototype": {
      const x = originX - 160;
      const y = originY - 300;
      return convertToExcalidrawElements([
        {
          type: "rectangle",
          x,
          y,
          width: 320,
          height: 600,
          backgroundColor: "#ffffff",
          strokeColor: "#0f172a",
          strokeWidth: 2,
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
        },
        {
          type: "rectangle",
          x: x + 16,
          y: y + 20,
          width: 288,
          height: 44,
          backgroundColor: "#f1f5f9",
          strokeColor: "#cbd5e1",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: isPt ? "Cabeçalho do App" : "App Header", fontSize: 15, strokeColor: "#0f172a" },
        },
        {
          type: "rectangle",
          x: x + 16,
          y: y + 84,
          width: 288,
          height: 150,
          backgroundColor: "#e0e7ff",
          strokeColor: "#818cf8",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: isPt ? "Hero / Banner" : "Hero / Banner", fontSize: 16, strokeColor: "#312e81" },
        },
        {
          type: "rectangle",
          x: x + 16,
          y: y + 254,
          width: 288,
          height: 110,
          backgroundColor: "#f8fafc",
          strokeColor: "#cbd5e1",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: isPt ? "Card de Conteúdo" : "Content Card", fontSize: 15, strokeColor: "#334155" },
        },
        {
          type: "rectangle",
          x: x + 16,
          y: y + 528,
          width: 288,
          height: 50,
          backgroundColor: "#2563eb",
          strokeColor: "#1d4ed8",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: isPt ? "Botão Principal" : "Primary CTA", fontSize: 16, strokeColor: "#ffffff" },
        },
      ] as never);
    }

    case "document": {
      const x = originX - 240;
      const y = originY - 260;
      return convertToExcalidrawElements([
        {
          type: "rectangle",
          x,
          y,
          width: 480,
          height: 520,
          backgroundColor: "#ffffff",
          strokeColor: "#cbd5e1",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
        },
        {
          type: "text",
          x: x + 32,
          y: y + 32,
          text: isPt ? "Título do Documento" : "Document Title",
          fontSize: 28,
          strokeColor: "#0f172a",
        },
        {
          type: "text",
          x: x + 32,
          y: y + 90,
          text: isPt
            ? "• Objetivo principal\n• Pontos-chave da reunião\n• Próximos passos e responsáveis"
            : "• Main objective\n• Key meeting takeaways\n• Next steps & owners",
          fontSize: 18,
          strokeColor: "#334155",
        },
      ] as never);
    }

    case "slides": {
      return convertToExcalidrawElements([
        {
          type: "frame",
          x: originX - 520,
          y: originY - 270,
          width: 480,
          height: 270,
          name: "Slide 1",
        },
        {
          type: "frame",
          x: originX + 40,
          y: originY - 270,
          width: 480,
          height: 270,
          name: "Slide 2",
        },
      ] as never);
    }

    case "diagram": {
      return convertToExcalidrawElements([
        {
          type: "ellipse",
          x: originX - 360,
          y: originY - 40,
          width: 140,
          height: 80,
          backgroundColor: "#dcfce7",
          strokeColor: "#16a34a",
          fillStyle: "solid",
          roughness: 0,
          label: { text: isPt ? "Início" : "Start", fontSize: 16, strokeColor: "#14532d" },
        },
        {
          type: "arrow",
          x: originX - 210,
          y: originY,
          width: 90,
          height: 0,
          strokeColor: "#475569",
          roughness: 0,
        },
        {
          type: "diamond",
          x: originX - 110,
          y: originY - 60,
          width: 160,
          height: 120,
          backgroundColor: "#fef3c7",
          strokeColor: "#d97706",
          fillStyle: "solid",
          roughness: 0,
          label: { text: isPt ? "Decisão?" : "Decision?", fontSize: 16, strokeColor: "#78350f" },
        },
        {
          type: "arrow",
          x: originX + 60,
          y: originY,
          width: 90,
          height: 0,
          strokeColor: "#475569",
          roughness: 0,
        },
        {
          type: "rectangle",
          x: originX + 160,
          y: originY - 40,
          width: 170,
          height: 80,
          backgroundColor: "#dbeafe",
          strokeColor: "#2563eb",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: isPt ? "Ação Final" : "Final Action", fontSize: 16, strokeColor: "#1e3a8a" },
        },
      ] as never);
    }

    case "webWireframe": {
      const x = originX - 420;
      const y = originY - 260;
      return convertToExcalidrawElements([
        {
          type: "rectangle",
          x,
          y,
          width: 840,
          height: 520,
          backgroundColor: "#ffffff",
          strokeColor: "#0f172a",
          strokeWidth: 2,
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
        },
        {
          type: "rectangle",
          x,
          y,
          width: 840,
          height: 44,
          backgroundColor: "#f1f5f9",
          strokeColor: "#94a3b8",
          fillStyle: "solid",
          roughness: 0,
          label: {
            text: isPt ? "Navegador  •  app.kairo.local" : "Browser  •  app.kairo.local",
            fontSize: 14,
            strokeColor: "#475569",
          },
        },
        {
          type: "rectangle",
          x: x + 16,
          y: y + 60,
          width: 170,
          height: 440,
          backgroundColor: "#f8fafc",
          strokeColor: "#cbd5e1",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: {
            text: isPt ? "Menu Lateral\n\n• Início\n• Projetos\n• Protótipos\n• Ajustes" : "Sidebar\n\n• Home\n• Projects\n• Prototypes\n• Settings",
            fontSize: 15,
            strokeColor: "#334155",
          },
        },
        {
          type: "rectangle",
          x: x + 206,
          y: y + 60,
          width: 194,
          height: 100,
          backgroundColor: "#eff6ff",
          strokeColor: "#93c5fd",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: isPt ? "Métrica 1\n1.240" : "Metric 1\n1,240", fontSize: 16, strokeColor: "#1e3a8a" },
        },
        {
          type: "rectangle",
          x: x + 416,
          y: y + 60,
          width: 194,
          height: 100,
          backgroundColor: "#f0fdf4",
          strokeColor: "#86efac",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: isPt ? "Métrica 2\n+28%" : "Metric 2\n+28%", fontSize: 16, strokeColor: "#14532d" },
        },
        {
          type: "rectangle",
          x: x + 626,
          y: y + 60,
          width: 194,
          height: 100,
          backgroundColor: "#fef3c7",
          strokeColor: "#fcd34d",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: isPt ? "Métrica 3\n42" : "Metric 3\n42", fontSize: 16, strokeColor: "#78350f" },
        },
        {
          type: "rectangle",
          x: x + 206,
          y: y + 180,
          width: 614,
          height: 320,
          backgroundColor: "#f8fafc",
          strokeColor: "#cbd5e1",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: {
            text: isPt ? "Área Principal de Conteúdo / Tabela / Gráfico" : "Main Content Area / Table / Chart",
            fontSize: 17,
            strokeColor: "#475569",
          },
        },
      ] as never);
    }

    case "screenFlow": {
      const titles = isPt
        ? ["1. Login", "2. Tela Inicial", "3. Detalhes"]
        : ["1. Sign In", "2. Home Screen", "3. Details"];
      const accents = ["#e0e7ff", "#dcfce7", "#fef3c7"];
      const items: unknown[] = [];
      titles.forEach((title, i) => {
        const sx = originX - 460 + i * 340;
        const sy = originY - 220;
        items.push({
          type: "rectangle",
          x: sx,
          y: sy,
          width: 240,
          height: 440,
          backgroundColor: "#ffffff",
          strokeColor: "#0f172a",
          strokeWidth: 2,
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
        });
        items.push({
          type: "rectangle",
          x: sx + 14,
          y: sy + 16,
          width: 212,
          height: 40,
          backgroundColor: accents[i],
          strokeColor: "#94a3b8",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: title, fontSize: 15, strokeColor: "#0f172a" },
        });
        items.push({
          type: "rectangle",
          x: sx + 14,
          y: sy + 76,
          width: 212,
          height: 260,
          backgroundColor: "#f8fafc",
          strokeColor: "#cbd5e1",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: {
            text: isPt ? "Conteúdo da tela" : "Screen content",
            fontSize: 14,
            strokeColor: "#64748b",
          },
        });
        items.push({
          type: "rectangle",
          x: sx + 14,
          y: sy + 366,
          width: 212,
          height: 46,
          backgroundColor: "#4f46e5",
          strokeColor: "#3730a3",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: isPt ? "Continuar →" : "Continue →", fontSize: 15, strokeColor: "#ffffff" },
        });
        if (i < 2) {
          items.push({
            type: "arrow",
            x: sx + 248,
            y: sy + 220,
            width: 84,
            height: 0,
            strokeColor: "#4f46e5",
            strokeWidth: 2,
            roughness: 0,
          });
        }
      });
      return convertToExcalidrawElements(items as never);
    }

    case "mindmap": {
      const branches = isPt
        ? [
            { text: "Público-alvo", dx: -320, dy: -130, bg: "#dbeafe", stroke: "#2563eb" },
            { text: "Funcionalidades", dx: 180, dy: -130, bg: "#dcfce7", stroke: "#16a34a" },
            { text: "Tecnologia", dx: -320, dy: 80, bg: "#fef3c7", stroke: "#d97706" },
            { text: "Próximos Passos", dx: 180, dy: 80, bg: "#fce7f3", stroke: "#db2777" },
          ]
        : [
            { text: "Target Audience", dx: -320, dy: -130, bg: "#dbeafe", stroke: "#2563eb" },
            { text: "Core Features", dx: 180, dy: -130, bg: "#dcfce7", stroke: "#16a34a" },
            { text: "Tech Stack", dx: -320, dy: 80, bg: "#fef3c7", stroke: "#d97706" },
            { text: "Next Steps", dx: 180, dy: 80, bg: "#fce7f3", stroke: "#db2777" },
          ];
      const items: unknown[] = [
        {
          type: "ellipse",
          x: originX - 95,
          y: originY - 45,
          width: 190,
          height: 90,
          backgroundColor: "#e0e7ff",
          strokeColor: "#4f46e5",
          strokeWidth: 2,
          fillStyle: "solid",
          roughness: 0,
          label: { text: isPt ? "Ideia Central" : "Central Topic", fontSize: 18, strokeColor: "#1e1b4b" },
        },
      ];
      branches.forEach((b) => {
        const bx = originX + b.dx;
        const by = originY + b.dy;
        items.push({
          type: "rectangle",
          x: bx,
          y: by,
          width: 165,
          height: 68,
          backgroundColor: b.bg,
          strokeColor: b.stroke,
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: b.text, fontSize: 15, strokeColor: "#0f172a" },
        });
        const fromX = b.dx < 0 ? originX - 95 : originX + 95;
        const fromY = originY;
        const toX = b.dx < 0 ? bx + 165 : bx;
        const toY = by + 34;
        items.push({
          type: "arrow",
          x: fromX,
          y: fromY,
          width: toX - fromX,
          height: toY - fromY,
          strokeColor: b.stroke,
          strokeWidth: 2,
          roughness: 0,
        });
      });
      return convertToExcalidrawElements(items as never);
    }

    case "retrospective": {
      const cols = isPt
        ? [
            { title: "O que foi bem", bg: "#dcfce7", note: "Entrega rápida!" },
            { title: "O que melhorar", bg: "#fef3c7", note: "Mais testes" },
            { title: "Plano de ação", bg: "#dbeafe", note: "Definir checklist" },
          ]
        : [
            { title: "Went Well", bg: "#dcfce7", note: "Fast delivery!" },
            { title: "To Improve", bg: "#fef3c7", note: "More testing" },
            { title: "Action Items", bg: "#dbeafe", note: "Create checklist" },
          ];
      const items: unknown[] = [];
      cols.forEach((col, i) => {
        const cx = originX - 380 + i * 265;
        items.push({
          type: "rectangle",
          x: cx,
          y: originY - 210,
          width: 245,
          height: 420,
          backgroundColor: "#ffffff",
          strokeColor: "#cbd5e1",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
        });
        items.push({
          type: "rectangle",
          x: cx + 12,
          y: originY - 196,
          width: 221,
          height: 44,
          backgroundColor: col.bg,
          strokeColor: "#94a3b8",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: col.title, fontSize: 16, strokeColor: "#0f172a" },
        });
        items.push({
          type: "rectangle",
          x: cx + 22,
          y: originY - 134,
          width: 200,
          height: 110,
          backgroundColor: "#fef08a",
          strokeColor: "#ca8a04",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: col.note, fontSize: 15, strokeColor: "#0f172a" },
        });
      });
      return convertToExcalidrawElements(items as never);
    }
  }
}

type CardSpec = {
  key: string;
  dx: number;
  dy: number;
  title: string;
  category: CardCategory;
  status: CardStatus;
  tags: string[];
  code?: string;
  notes?: string;
  spoiler?: boolean;
  width?: number;
  height?: number;
};

type EdgeSpec = { from: string; to: string; label?: string; color?: string };

function buildConnectedCards(
  originX: number,
  originY: number,
  cards: CardSpec[],
  edges: EdgeSpec[]
): unknown[] {
  const stamp = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const idByKey = new Map<string, string>();
  const boxByKey = new Map<string, { cx: number; cy: number; w: number; h: number }>();
  const all: Record<string, unknown>[] = [];

  for (const c of cards) {
    const id = `kcard-${c.key}-${stamp}`;
    idByKey.set(c.key, id);
    const w = c.width ?? 250;
    const h = c.height ?? 132;
    const cx = originX + c.dx;
    const cy = originY + c.dy;
    boxByKey.set(c.key, { cx, cy, w, h });
    const created = createInvestigationCardElements(cx, cy, {
      id,
      title: c.title,
      category: c.category,
      status: c.status,
      tags: c.tags,
      code: c.code,
      notes: c.notes,
      spoiler: c.spoiler,
      width: w,
      height: h,
    }) as unknown as Record<string, unknown>[];
    all.push(...created);
  }

  for (const e of edges) {
    const fromId = idByKey.get(e.from);
    const toId = idByKey.get(e.to);
    const fromBox = boxByKey.get(e.from);
    const toBox = boxByKey.get(e.to);
    if (!fromId || !toId || !fromBox || !toBox) continue;

    const dx = toBox.cx - fromBox.cx;
    const dy = toBox.cy - fromBox.cy;
    const startX = fromBox.cx + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) * (fromBox.w / 2) : 0);
    const startY = fromBox.cy + (Math.abs(dx) <= Math.abs(dy) ? Math.sign(dy) * (fromBox.h / 2) : 0);
    const endX = toBox.cx - (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) * (toBox.w / 2) : 0);
    const endY = toBox.cy - (Math.abs(dx) <= Math.abs(dy) ? Math.sign(dy) * (toBox.h / 2) : 0);

    const arrowEls = convertToExcalidrawElements([
      {
        type: "arrow",
        x: startX,
        y: startY,
        width: endX - startX,
        height: endY - startY,
        strokeColor: e.color ?? "#e11d48",
        strokeWidth: 2,
        roughness: 0,
        endArrowhead: "arrow",
        ...(e.label ? { label: { text: e.label, fontSize: 13, strokeColor: "#9f1239" } } : {}),
      } as never,
    ]) as unknown as Record<string, unknown>[];

    const arrow = arrowEls[0];
    if (!arrow) continue;
    arrow.startBinding = { elementId: fromId, focus: 0, gap: 6 };
    arrow.endBinding = { elementId: toId, focus: 0, gap: 6 };

    for (const el of all) {
      if (el.id === fromId || el.id === toId) {
        const prev = Array.isArray(el.boundElements) ? el.boundElements : [];
        el.boundElements = [...prev, { id: arrow.id, type: "arrow" }];
      }
    }
    all.push(...arrowEls);
  }

  return all;
}

function buildInvestigationWallTemplate(originX: number, originY: number, lang: Language): unknown[] {
  const isPt = lang === "pt-BR";
  const cards: CardSpec[] = isPt
    ? [
        {
          key: "mystery",
          dx: 0,
          dy: -200,
          title: "Mistério Central:\nPorta da Sala 46",
          category: "theory",
          status: "investigating",
          tags: ["principal", "final"],
          notes: "Objetivo principal da investigação. Conectar todas as salas, senhas e pistas que levam à abertura.",
        },
        {
          key: "room",
          dx: -340,
          dy: 30,
          title: "Biblioteca (Ala Oeste)",
          category: "room",
          status: "confirmed",
          tags: ["mapa", "livros"],
          code: "B3",
          notes: "Livro com páginas rasgadas menciona uma alavanca escondida atrás de um quadro.",
        },
        {
          key: "clue",
          dx: 0,
          dy: 30,
          title: "Bilhete no Relógio",
          category: "clue",
          status: "investigating",
          tags: ["horário", "símbolo"],
          notes: "Ponteiros parados em 04:15. Pode corresponder à ordem dos quadros no corredor.",
        },
        {
          key: "code",
          dx: 340,
          dy: 30,
          title: "Senha do Cofre",
          category: "code",
          status: "open",
          tags: ["cofre", "números"],
          code: "0415?",
          notes: "Testar na próxima run dentro do Escritório.",
        },
        {
          key: "item",
          dx: -180,
          dy: 240,
          title: "Chave de Latão",
          category: "item",
          status: "confirmed",
          tags: ["chave", "inventário"],
          notes: "Encontrada na despensa. Abre a gaveta trancada.",
        },
        {
          key: "suspect",
          dx: 180,
          dy: 240,
          title: "Anotação do Mordomo",
          category: "suspect",
          status: "open",
          tags: ["carta", "diário"],
          notes: "Cita que apenas 3 símbolos são verdadeiros.",
        },
      ]
    : [
        {
          key: "mystery",
          dx: 0,
          dy: -200,
          title: "Core Mystery:\nRoom 46 Door",
          category: "theory",
          status: "investigating",
          tags: ["main", "endgame"],
          notes: "Main investigation goal. Link every room, cipher, and clue required to unlock it.",
        },
        {
          key: "room",
          dx: -340,
          dy: 30,
          title: "West Wing Library",
          category: "room",
          status: "confirmed",
          tags: ["map", "books"],
          code: "B3",
          notes: "Torn book pages mention a hidden lever behind a portrait.",
        },
        {
          key: "clue",
          dx: 0,
          dy: 30,
          title: "Clock Note",
          category: "clue",
          status: "investigating",
          tags: ["time", "symbol"],
          notes: "Hands stopped at 04:15. Might match painting order in the hall.",
        },
        {
          key: "code",
          dx: 340,
          dy: 30,
          title: "Safe Passcode",
          category: "code",
          status: "open",
          tags: ["safe", "digits"],
          code: "0415?",
          notes: "Test on the next run inside the Study.",
        },
        {
          key: "item",
          dx: -180,
          dy: 240,
          title: "Brass Key",
          category: "item",
          status: "confirmed",
          tags: ["key", "inventory"],
          notes: "Found in the pantry. Unlocks the sealed drawer.",
        },
        {
          key: "suspect",
          dx: 180,
          dy: 240,
          title: "Butler's Entry",
          category: "suspect",
          status: "open",
          tags: ["letter", "journal"],
          notes: "Claims only 3 of the wall symbols are genuine.",
        },
      ];

  const edges: EdgeSpec[] = [
    { from: "room", to: "mystery", label: isPt ? "menciona" : "mentions" },
    { from: "clue", to: "mystery", label: isPt ? "liga a" : "links to" },
    { from: "clue", to: "code", label: isPt ? "gera senha?" : "yields code?" },
    { from: "item", to: "room", label: isPt ? "abre" : "unlocks" },
    { from: "suspect", to: "clue", label: isPt ? "confirma?" : "confirms?" },
  ];

  return buildConnectedCards(originX, originY, cards, edges);
}

function buildMansionGridTemplate(originX: number, originY: number, lang: Language): unknown[] {
  const isPt = lang === "pt-BR";
  const cols = ["A", "B", "C", "D", "E"];
  const rows = 5;
  const cell = 128;
  const gap = 10;
  const gridX = originX - 420;
  const gridY = originY - (rows * (cell + gap)) / 2;
  const items: unknown[] = [
    {
      type: "text",
      x: gridX,
      y: gridY - 46,
      text: isPt ? "Mapa da Mansão (5×5) — Coordenadas A1–E5" : "Mansion Floor Grid (5×5) — Coordinates A1–E5",
      fontSize: 22,
      strokeColor: "#0f172a",
    },
  ];

  for (let r = 0; r < rows; r++) {
    const rank = rows - r;
    for (let c = 0; c < cols.length; c++) {
      const isTarget = r === 0 && c === 2;
      const isEntrance = r === rows - 1 && c === 2;
      const bg = isTarget ? "#fef3c7" : isEntrance ? "#dbeafe" : "#ffffff";
      const stroke = isTarget ? "#d97706" : isEntrance ? "#2563eb" : "#94a3b8";
      const label = isTarget
        ? `${cols[c]}${rank}\n${isPt ? "Antecâmara" : "Antechamber"}`
        : isEntrance
          ? `${cols[c]}${rank}\n${isPt ? "Entrada" : "Entrance Hall"}`
          : `${cols[c]}${rank}`;
      items.push({
        type: "rectangle",
        x: gridX + c * (cell + gap),
        y: gridY + r * (cell + gap),
        width: cell,
        height: cell,
        backgroundColor: bg,
        strokeColor: stroke,
        strokeWidth: isTarget || isEntrance ? 2.5 : 1.5,
        fillStyle: "solid",
        roughness: 0,
        roundness: { type: 3 },
        label: { text: label, fontSize: 14, strokeColor: "#0f172a" },
      });
    }
  }

  const baseEls = convertToExcalidrawElements(items as never);
  const sideCards = buildConnectedCards(
    originX + 430,
    originY,
    isPt
      ? [
          {
            key: "roomNote",
            dx: 0,
            dy: -180,
            title: "Regra de Draft / Portas",
            category: "room",
            status: "investigating",
            tags: ["salas", "regras"],
            code: "C1→C5",
            notes: "Anote aqui condições especiais de salas (ex.: só aparece nos cantos, precisa de gema, gira portas).",
          },
          {
            key: "codeNote",
            dx: 0,
            dy: 0,
            title: "Códigos Encontrados",
            category: "code",
            status: "open",
            tags: ["senhas"],
            code: "—",
            notes: "Guarde senhas de cofres, terminais e cadeados.",
          },
          {
            key: "itemNote",
            dx: 0,
            dy: 180,
            title: "Itens & Chaves da Run",
            category: "item",
            status: "open",
            tags: ["inventário"],
            notes: "Rastreie chaves especiais, combinações da oficina e itens permanentes.",
          },
        ]
      : [
          {
            key: "roomNote",
            dx: 0,
            dy: -180,
            title: "Room Drafting Rules",
            category: "room",
            status: "investigating",
            tags: ["rooms", "rules"],
            code: "C1→C5",
            notes: "Track room placement rules (corners only, gem cost, door orientations).",
          },
          {
            key: "codeNote",
            dx: 0,
            dy: 0,
            title: "Discovered Codes",
            category: "code",
            status: "open",
            tags: ["ciphers"],
            code: "—",
            notes: "Store safe combinations, terminal passwords, and padlocks.",
          },
          {
            key: "itemNote",
            dx: 0,
            dy: 180,
            title: "Run Items & Keys",
            category: "item",
            status: "open",
            tags: ["inventory"],
            notes: "Track special keys, workshop combos, and permanent unlocks.",
          },
        ],
    []
  );

  return [...baseEls, ...sideCards];
}

function buildCipherTrackerTemplate(originX: number, originY: number, lang: Language): unknown[] {
  const isPt = lang === "pt-BR";
  const headers = isPt
    ? ["Local / Sala", "Pista / Símbolo", "Código", "Status"]
    : ["Location / Room", "Clue / Symbol", "Code", "Status"];
  const colW = 190;
  const rowH = 54;
  const startX = originX - (headers.length * colW) / 2;
  const startY = originY - 260;
  const tableItems: unknown[] = [];

  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < headers.length; c++) {
      const isHeader = r === 0;
      tableItems.push({
        type: "rectangle",
        x: startX + c * colW,
        y: startY + r * rowH,
        width: colW,
        height: rowH,
        backgroundColor: isHeader ? "#fce7f3" : "#ffffff",
        strokeColor: isHeader ? "#db2777" : "#94a3b8",
        fillStyle: "solid",
        roughness: 0,
        label: {
          text: isHeader
            ? headers[c]
            : c === 0
              ? `${isPt ? "Sala" : "Room"} #${r}`
              : c === 3
                ? isPt ? "Em aberto" : "Open"
                : "—",
          fontSize: 14,
          strokeColor: "#0f172a",
        },
      });
    }
  }

  const tableEls = convertToExcalidrawElements(tableItems as never);
  const cards = buildConnectedCards(
    originX,
    originY + 140,
    isPt
      ? [
          {
            key: "c1",
            dx: -300,
            dy: 0,
            title: "Cifra de Quadros",
            category: "code",
            status: "investigating",
            tags: ["cifra", "letras"],
            code: "A-?-?-E",
            notes: "Compare o par de quadros de cada sala para extrair a letra faltante.",
          },
          {
            key: "c2",
            dx: 0,
            dy: 0,
            title: "Hipótese da Frase",
            category: "theory",
            status: "open",
            tags: ["teoria"],
            notes: "Juntar as letras por fileira da mansão.",
          },
          {
            key: "c3",
            dx: 300,
            dy: 0,
            title: "Prova Confirmada",
            category: "clue",
            status: "confirmed",
            tags: ["validado"],
            notes: "Confirmado no cofre da sala principal.",
          },
        ]
      : [
          {
            key: "c1",
            dx: -300,
            dy: 0,
            title: "Painting Cipher",
            category: "code",
            status: "investigating",
            tags: ["cipher", "letters"],
            code: "A-?-?-E",
            notes: "Compare painting pairs in each room to extract the missing letter.",
          },
          {
            key: "c2",
            dx: 0,
            dy: 0,
            title: "Phrase Hypothesis",
            category: "theory",
            status: "open",
            tags: ["theory"],
            notes: "Combine letters row by row across the grid.",
          },
          {
            key: "c3",
            dx: 300,
            dy: 0,
            title: "Confirmed Proof",
            category: "clue",
            status: "confirmed",
            tags: ["verified"],
            notes: "Verified against the main room safe.",
          },
        ],
    [
      { from: "c1", to: "c2", label: isPt ? "forma" : "forms" },
      { from: "c3", to: "c2", label: isPt ? "valida" : "validates", color: "#059669" },
    ]
  );

  return [...tableEls, ...cards];
}

export const KAIRO_TEMPLATES: TemplateDefinition[] = [
  {
    id: "investigation-wall",
    category: "investigation",
    name: { "pt-BR": "Mural de Investigação", en: "Investigation Evidence Wall" },
    description: {
      "pt-BR": "Cartões de pista, salas, códigos e teorias já conectados por linhas de investigação.",
      en: "Clue, room, cipher, and theory cards pre-linked with red investigation threads.",
    },
    accent: "#e11d48",
    build: (x, y, lang) => buildInvestigationWallTemplate(x, y, lang),
  },
  {
    id: "room-grid-mansion",
    category: "investigation",
    name: { "pt-BR": "Mapa de Mansão 5×5 (Puzzle)", en: "5×5 Mansion Room Grid (Puzzle)" },
    description: {
      "pt-BR": "Grade de salas estilo Blue Prince (A1–E5) com entrada, antecâmara e cartões de apoio.",
      en: "Blue Prince-style room grid (A1–E5) with entrance, antechamber, and side tracking cards.",
    },
    accent: "#0284c7",
    build: (x, y, lang) => buildMansionGridTemplate(x, y, lang),
  },
  {
    id: "cipher-theory-tracker",
    category: "investigation",
    name: { "pt-BR": "Rastreador de Códigos & Teorias", en: "Cipher & Theory Tracker" },
    description: {
      "pt-BR": "Tabela de cifras/senhas + cartões de hipóteses ligados a provas confirmadas.",
      en: "Cipher & password table paired with connected hypothesis and proof cards.",
    },
    accent: "#db2777",
    build: (x, y, lang) => buildCipherTrackerTemplate(x, y, lang),
  },
  {
    id: "kanban-sprint",
    category: "agile",
    name: { "pt-BR": "Quadro Kanban de Sprint", en: "Sprint Kanban Board" },
    description: {
      "pt-BR": "Organize tarefas em colunas de A Fazer, Em Progresso e Concluído.",
      en: "Organize tasks into To Do, In Progress, and Done columns.",
    },
    accent: "#3b82f6",
    build: (x, y, lang) => buildBlockElements("kanban", x, y, lang),
  },
  {
    id: "impact-effort-matrix",
    category: "strategy",
    name: { "pt-BR": "Matriz Impacto × Esforço", en: "Impact × Effort Matrix" },
    description: {
      "pt-BR": "Priorize ideias visualmente em quatro quadrantes claros.",
      en: "Visually prioritize ideas across four clear quadrants.",
    },
    accent: "#10b981",
    build: (x, y, lang) => buildBlockElements("matrix", x, y, lang),
  },
  {
    id: "product-roadmap",
    category: "planning",
    name: { "pt-BR": "Linha do Tempo / Roadmap", en: "Product Timeline / Roadmap" },
    description: {
      "pt-BR": "Mapeie marcos do projeto da descoberta até o lançamento.",
      en: "Map project milestones from discovery through launch.",
    },
    accent: "#6366f1",
    build: (x, y, lang) => buildBlockElements("timeline", x, y, lang),
  },
  {
    id: "mobile-wireframe",
    category: "design",
    name: { "pt-BR": "Protótipo de App Mobile", en: "Mobile App Wireframe" },
    description: {
      "pt-BR": "Estrutura inicial de tela mobile para desenhar fluxos rapidamente.",
      en: "Starter mobile screen wireframe for fast flow sketching.",
    },
    accent: "#8b5cf6",
    build: (x, y, lang) => buildBlockElements("prototype", x, y, lang),
  },
  {
    id: "flowchart-basic",
    category: "design",
    name: { "pt-BR": "Fluxograma de Processo", en: "Process Flowchart" },
    description: {
      "pt-BR": "Diagrama com início, ponto de decisão e ações conectadas.",
      en: "Diagram with start, decision node, and connected actions.",
    },
    accent: "#f59e0b",
    build: (x, y, lang) => buildBlockElements("diagram", x, y, lang),
  },
  {
    id: "presentation-slides",
    category: "planning",
    name: { "pt-BR": "Quadros de Apresentação", en: "Presentation Slide Frames" },
    description: {
      "pt-BR": "Crie apresentações em proporção 16:9 diretamente no quadro infinito.",
      en: "Build 16:9 presentations right inside the infinite canvas.",
    },
    accent: "#ec4899",
    build: (x, y, lang) => buildBlockElements("slides", x, y, lang),
  },
  {
    id: "web-wireframe",
    category: "design",
    name: { "pt-BR": "Wireframe Web / Dashboard", en: "Desktop Web Wireframe" },
    description: {
      "pt-BR": "Estrutura completa de sistema web com menu lateral, métricas e área principal.",
      en: "Complete web dashboard wireframe with sidebar, metrics, and main panel.",
    },
    accent: "#0ea5e9",
    build: (x, y, lang) => buildBlockElements("webWireframe", x, y, lang),
  },
  {
    id: "mobile-screen-flow",
    category: "design",
    name: { "pt-BR": "Fluxo de Telas Mobile", en: "Connected Mobile Screen Flow" },
    description: {
      "pt-BR": "Três telas de protótipo conectadas por setas para mapear jornadas do usuário.",
      en: "Three connected mobile screens with arrows to map user journeys.",
    },
    accent: "#7c3aed",
    build: (x, y, lang) => buildBlockElements("screenFlow", x, y, lang),
  },
  {
    id: "mind-map",
    category: "strategy",
    name: { "pt-BR": "Mapa Mental", en: "Mind Map" },
    description: {
      "pt-BR": "Estruture ideias a partir de um tema central com ramificações conectadas.",
      en: "Brainstorm from a central topic with four connected branches.",
    },
    accent: "#14b8a6",
    build: (x, y, lang) => buildBlockElements("mindmap", x, y, lang),
  },
  {
    id: "sprint-retrospective",
    category: "agile",
    name: { "pt-BR": "Retrospectiva de Sprint", en: "Sprint Retrospective" },
    description: {
      "pt-BR": "Colunas de O que foi bem, O que melhorar e Plano de ação com post-its.",
      en: "Went Well, To Improve, and Action Items columns with starter stickies.",
    },
    accent: "#f97316",
    build: (x, y, lang) => buildBlockElements("retrospective", x, y, lang),
  },
];
