import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { Language } from "../types/kairo";

export interface TemplateDefinition {
  id: string;
  category: "agile" | "design" | "strategy" | "planning";
  name: Record<Language, string>;
  description: Record<Language, string>;
  accent: string;
  build: (originX: number, originY: number, lang: Language) => unknown[];
}

export type BlockType =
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

export function createStickyNoteElements(
  x: number,
  y: number,
  color: string,
  placeholder: string
) {
  return convertToExcalidrawElements([
    {
      type: "rectangle",
      x: x - 110,
      y: y - 110,
      width: 220,
      height: 220,
      backgroundColor: color,
      strokeColor: "#1e293b",
      strokeWidth: 1,
      fillStyle: "solid",
      roughness: 0,
      roundness: { type: 3 },
      label: {
        text: placeholder,
        fontSize: 18,
        strokeColor: "#0f172a",
      },
    } as never,
  ]);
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
    } as never,
  ]);
}

export function createStickerElement(x: number, y: number, emoji: string) {
  return convertToExcalidrawElements([
    {
      type: "text",
      x: x - 28,
      y: y - 28,
      text: emoji,
      fontSize: 56,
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

export const KAIRO_TEMPLATES: TemplateDefinition[] = [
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
