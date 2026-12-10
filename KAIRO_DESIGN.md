# Kairo — Guia de Design e UI/UX

> **Uso deste arquivo:** Contexto enxuto dedicado a sessões de **design, ícones, layout, cores, tipografia e polimento visual** do Kairo (economizando tokens sem carregar detalhes de backend/lógica).

## Regras de Fluxo
* **Git / Commits:** Nunca fazer `git commit` nem `git push` automaticamente — o usuário sempre faz os commits manualmente.
* **Idioma:** Toda nova interface deve suportar **PT-BR** e **EN** em `src/i18n/translations.ts`.
* **Temas:** Todo componente precisa respeitar as variáveis CSS de modo claro e modo escuro (`.kairo-app[data-theme="dark"]`) em `src/styles/kairo.css`.

---

## Direção Visual
* **Referência principal:** Limpeza e fluidez do **Miro** (barras flutuantes em pílula, ícones finos e autoexplicativos, submenus leves) + clareza de atalhos do **Excalidraw** (tecla de atalho sutil no canto inferior direito dos botões).
* **Princípios:**
  1. Canvas infinito sempre como protagonista; UI flutuante com bordas suaves (`border-radius: 12–22px`) e sombra sutil (`--kairo-shadow`).
  2. Ferramentas autoexplicativas (tooltips com título + descrição curta opcional).
  3. Ícone dinâmico na barra principal refletindo a subferramenta ativa (ex.: botão de desenho mostra Caneta, Marca-texto, Smart Drawing, Borracha ou Laço).
  4. Barra reposicionável nos 4 lados (`left`, `right`, `top`, `bottom`).

---

## Mapa de Arquivos de Design / UI
* `src/styles/kairo.css` — Tokens de cores (`:root` e `[data-theme="dark"]`), layout das barras, pílula de desenho, barra de edição de elementos, modais e drawer de boards.
* `src/components/TopBar.tsx` — Barra superior esquerda (logo/boards, título, menu `⋮`, exportar) e direita (status, enquadrar tudo, zoom, tema claro/escuro, idioma).
* `src/components/FloatingToolbar.tsx` — Barra principal reposicionável, card de Undo/Redo, pílula de desenho estilo Miro (6 ferramentas + 3 slots de predefinição + popover de espessura/cores) e ícones SVG customizados (`PenTipIcon`, `SmartDrawingIcon`, `PrecisionEraserIcon`).
* `src/components/ElementToolbar.tsx` — Barra flutuante contextual de edição direta ao selecionar elementos (fonte, tamanho, cor, alinhamento, preenchimento, borda, opacidade, camadas, duplicar, bloquear, agrupar, excluir).
* `src/components/TemplatesModal.tsx` — Galeria de templates com busca e categorias.
* `src/components/BoardsDrawer.tsx` — Painel lateral de múltiplos boards (busca, favoritos, duplicar, excluir).
* `src/components/CommentsLayer.tsx` — Pins e popovers de comentários no canvas.
* `src/i18n/translations.ts` — Textos e tooltips em PT-BR e EN.

## Design Tokens Atuais (`src/styles/kairo.css`)
* **Light:** `--kairo-surface: #ffffff`, `--kairo-border: #e2e8f0`, `--kairo-text: #0f172a`, `--kairo-primary: #4f46e5`.
* **Dark:** `--kairo-surface: #1e293b`, `--kairo-border: #334155`, `--kairo-text: #f8fafc`, `--kairo-primary: #818cf8`.
