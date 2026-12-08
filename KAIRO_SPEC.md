# Kairo — Especificação e Contexto do Projeto

> **Repositório:** `The-Jonas/Kairo` (Privado — código fechado, uso gratuito)  
> **Diretório local:** `C:\Github\Kairo`  
> **Data de início:** 08/12/2026

---

## 1. Visão Geral

O **Kairo** é uma plataforma de quadro infinito inspirada no **Miro** e no **Excalidraw**, mas com foco em ir além: além de quadros, diagramas e planilhas/tabelas com ferramentas ricas de desenho, o projeto também focará em **prototipagem** e, em fases futuras, **automações com IA** (como enviar/receber ações integradas a plataformas como WhatsApp ou Notion).

### Objetivos Principais
1. **Web + Desktop no futuro:** Funcionar como site acessível de qualquer dispositivo e futuramente como software local (ex.: Tauri/Electron) para uso offline/local.
2. **Gratuito e sem travas artificiais:** Uma alternativa que não limite o usuário a poucos quadros nem exija assinaturas caras.
3. **Interface limpa e autoexplicativa:** Todas as ferramentas visíveis de forma limpa, fáceis de acessar e com **descrição clara** de cada funcionalidade (tooltips/dicas).
4. **Bilíngue desde o início (PT-BR e EN):** Alcançar público global valorizando o Brasil, onde o projeto é desenvolvido.
5. **Hospedagem gratuita com código fechado:** Deploy via Vercel, Cloudflare Pages ou Netlify conectado ao repositório privado no GitHub.

---

## 2. Especificações Funcionais (PDF de Referência)

### Canvas e Persistência
* Criar boards do zero ou a partir de templates prontos.
* **Cor de fundo personalizável** (paleta rápida + seletor livre).
* **Grade de fundo configurável:** Sem grade, Grade com linhas ou Grade com pontos (estilo Miro).
* **Salvar / Importar / Exportar:**
  * Salvamento automático local (`localStorage` inicialmente).
  * Formato próprio **`.kairo`** (JSON com cena + metadados + grade + comentários) para salvar no Google Drive ou qualquer armazenamento.
  * Exportação em **PDF** e **PNG**.

### Barra de Ferramentas Flutuante (Reposicionável)
* Posicionamento configurável pelo usuário: **Esquerda, Direita, Em cima ou Embaixo**.
* **Undo / Redo** em card separado logo abaixo/ao lado da barra.
* **As 10 ferramentas principais:**
  1. **Selecionar:** Selecionar elemento específico ou por área com o mouse.
  2. **Inserir blocos/formatos:** Diagramas/fluxogramas, tabelas, timeline, kanban, matriz 2×2, protótipo mobile, documento, slides.
  3. **Templates prontos:** Modal estilo galeria com busca e categorias para adicionar ou substituir o board inteiro.
  4. **Nota adesiva (Sticky note):** Post-its coloridos rápidos.
  5. **Texto:** Modo clicar e escrever em qualquer lugar, com cor, fonte, negrito, itálico etc.
  6. **Formas e setas:** Retângulo, elipse, losango, setas e linhas (inclusive conectando textos ou imagens coladas com `Ctrl+C` / `Ctrl+V`).
  7. **Desenho livre:** Submenu flutuante com presets (**lápis, caneta, giz de cera, marcador**), espessura da linha, cores e **borracha**.
  8. **Quadros (Frames):** Criação de quadros em qualquer proporção de tela (livre, 16:9, 4:3, Mobile, A4).
  9. **Stickers:** Inserção de stickers no board.
  10. **Comentários:** Pins de comentário fixados no quadro (útil para revisão/compartilhamento).

### Menu Superior de Multi-ações
* Logo Kairo + título editável do board.
* Menu `⋮` com ações de **Board** (Novo board, Importar `.kairo`, Cor de fundo, Grade, Posição da barra, Preferências/Dicas, Limpar quadro).
* Menu rápido de exportação (`.kairo`, PDF, PNG).
* Indicador de salvamento local, Zoom (`100%`) e alternador rápido de idioma (`PT-BR` / `EN`).

---

## 3. Decisões Técnicas (Fase 1 — MVP)

* **Base escolhida:** **Vite + React + TypeScript** usando **`@excalidraw/excalidraw`** (licença MIT) como motor de canvas infinito, envolto pela **interface própria do Kairo** (Miro-style).
* **Exportação PDF:** `jspdf` renderizando o canvas do Excalidraw.
* **Ícones:** `lucide-react`.

---

## 4. Status Atual do Progresso

### Já concluído ✅
* Dependências instaladas via `npm install` (`@excalidraw/excalidraw`, `jspdf`, `lucide-react`, `react`, `vite`, `typescript`).
* Configuração base criada:
  * `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `index.html`, `.gitignore`.
* Núcleo e utilitários criados:
  * `src/types/kairo.ts` — Tipos do Kairo (ferramentas, preferências, comentários, formato `.kairo`).
  * `src/i18n/translations.ts` — Traduções completas em `pt-BR` e `en` (incluindo nomes e descrições de todas as ferramentas).
  * `src/utils/storage.ts` — Auto-save local, salvar/abrir `.kairo`, exportar PDF e PNG.
  * `src/utils/excalidrawBuilders.ts` — Geradores de notas adesivas, frames por proporção, stickers, blocos (Kanban, Tabela, Timeline, Matriz 2×2, Protótipo Mobile, Documento, Slides, Fluxograma) e catálogo de templates.
* Componentes de UI criados:
  * `src/styles/kairo.css`
  * `src/components/TopBar.tsx`
  * `src/components/TemplatesModal.tsx`
  * `src/components/FloatingToolbar.tsx` (barra reposicionável com as 10 ferramentas + submenus flutuantes + Undo/Redo + tooltips com descrição)
  * `src/components/CommentsLayer.tsx` (camada de comentários fixados em coordenadas do canvas)
* Entrada e integração principal:
  * `src/App.tsx` e `src/main.tsx` integrando `<Excalidraw />`, grade customizada (linhas/pontos), `TopBar`, `FloatingToolbar`, `TemplatesModal`, `CommentsLayer` e auto-save.
* Build de produção validado (`npm run build` — `tsc -b && vite build` passou sem erros).

### Próximos passos imediatos 🔜
1. Testar a aplicação rodando localmente (`npm run dev`) e revisar visualmente as ferramentas e fluxos.
2. Fazer o primeiro commit e push para `The-Jonas/Kairo` (e remover `LICENSE` caso o usuário confirme que não quer licença open-source no repo).
