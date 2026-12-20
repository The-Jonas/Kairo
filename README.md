<div align="center">

# Kairo

**Canvas infinito, prototipagem visual, apresentações e organização de ideias — 100% local-first e sem login.**

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![IndexedDB](https://img.shields.io/badge/Storage-IndexedDB%20Local--First-10B981?style=flat-square)](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
[![i18n](https://img.shields.io/badge/i18n-PT--BR%20%7C%20EN-6366F1?style=flat-square)](#)

<br />

![Interface do Kairo](./docs/kairo-preview.png)

</div>

---

## Sobre o Projeto

O **Kairo** é uma aplicação web de **quadro infinito e prototipagem** inspirada no melhor do **Miro**, **Figma** e **Excalidraw**, projetada com foco em **experiência de interface (UI/UX)**, **arquitetura modular** e **persistência local estruturada em banco de dados no navegador (IndexedDB)** — sem exigir login, cadastro ou servidor externo.

Todo o estado dos quadros, imagens anexadas, templates personalizados e histórico de versões é salvo automaticamente na máquina do usuário, com suporte completo a exportação e importação portável (`.kairo.json`, **PNG** e **PDF**).

---

## Principais Funcionalidades

### Canvas Infinito & UI/UX Estilo Figma / Miro
- **Barra contextual inteligente:** aparece automaticamente acima ou abaixo do elemento selecionado, adaptando-se às bordas da tela e compactando controles em seleções múltiplas mistas.
- **Auto-pan suave nas bordas:** ao arrastar elementos até as extremidades da tela, a câmera acompanha o movimento automaticamente.
- **Guias inteligentes de alinhamento (Snap Guides)** e **painel fixo de Camadas & Estilo** (opacidade, ordem de camadas incluindo texto atrás/na frente de imagens, duplicação e exclusão).
- **Temas Claro e Escuro** completos, grade personalizável (pontilhada, quadriculada, isométrica ou limpa) e **interface bilíngue (`PT-BR` / `EN`)**.

### Bloco de Notas Adesivas & Texto Rico
- **Bloco de Notas Adesivas (estilo Miro):** animação suave em curvas Bézier ao passar o mouse e destacar folhas, título editável inline com crescimento dinâmico, formatos **Quadrado** e **Retangular**, cores personalizadas, tags herdadas automaticamente e **texto `Auto`** que reduz em tempo real conforme você digita.
- **Texto Rico avançado:** 16 fontes Google Fonts, formatação por trecho selecionado (cor, negrito, itálico, sublinhado, tachado, realce), listas, rotação 360° pelos cantos, largura adaptativa, 4 conectores de seta e **marca-texto acoplado às palavras**.

### Desenho, Conectores & Manipulação de Imagens
- **Barra de Desenho (`P`):** Caneta, Marca-texto e Smart Drawing (cada um com 3 predefinições customizáveis), Borracha geral, Borracha de precisão, Borracha de traço e Laço — com troca rápida via **scroll do mouse** (`Scroll` na barra ou `Alt + Scroll` no canvas).
- **Setas e Conectores Inteligentes:** modo reto, curvado fluido (com adição/remoção de polos via duplo clique) e cotovelo ortogonal 90° estrito, mantendo ancoragem nas bordas de imagens, notas, cartões e textos.
- **Edição de Imagens:** corte interativo com duplo clique (livre, 1:1, 16:9, 4:3, 3:4, círculo e corte espelhado com `Alt`), espelhamento horizontal, substituição, download, metadados e desenhos/textos acoplados proporcionalmente.

### Modo Investigação, Slides & Gestão de Boards
- **Cartões de Pista & Dossiê:** cartões estruturados com painel lateral de detalhes, tipo, status, código, tags, spoiler, **busca global (`Ctrl+F`)** e **Modo Foco de Conexões** (destaque de grafo conectado).
- **Slides & Apresentação:** quadros brancos `16:9` lado a lado com miniaturas ao vivo (incluindo imagens, stickers, textos e desenhos), reordenação, renomeação inline e **modo apresentação em tela cheia** com transição suave de câmera e ponteiro laser (`L`).
- **Meus Boards & Templates:** drawer com mini-preview SVG de cada quadro, busca, favoritos, ordenação, modo lista/grade, renomeação inline, histórico de versões com restauração e biblioteca de templates (nativos + **Meus Templates** salvos pelo usuário).

---

## Arquitetura de Dados & Persistência Local

O Kairo foi construído para operar de forma **local-first**, separando preferências leves de dados volumosos (cenas, imagens binárias em base64, histórico e templates) em um banco **IndexedDB** estruturado com fallback seguro:

```mermaid
flowchart LR
    UI["Interface React + Canvas Excalidraw"] --> State["Estado da Sessão (Boards, RichTexts, Comments)"]
    State --> Storage["Camada de Persistência (src/utils/storage.ts)"]
    Storage --> IDB[("IndexedDB (kairo-db)\nBoards · Histórico · Templates")]
    Storage --> LS[("localStorage\nPreferências & Tema")]
    State --> Export["Exportação Portável\n.kairo.json · PNG · PDF"]
```

### Estrutura do Projeto

```text
src/
├── components/
│   ├── element-toolbar/   # Controles contextuais (setas, imagens, formas, texto, menu)
│   ├── investigation/     # Cartões de pista, dossiê lateral, busca Ctrl+F e foco de grafo
│   ├── notes/             # Bloco de notas estilo Miro, animação Bézier, auto-fit de texto
│   ├── slides/            # Painel de slides, miniaturas SVG ao vivo e modo apresentação
│   ├── BoardsDrawer.tsx   # Gerenciador Meus Boards (lista/grade, preview SVG, favoritos)
│   ├── FloatingToolbar.tsx# Barra principal redimensionável com atalhos e submenus
│   ├── QuickConnectors.tsx# Conectores rápidos, curvas progressivas e cotovelo 90°
│   ├── QuickInspector.tsx # Painel fixo de Camadas & Estilo
│   ├── RichTextLayer.tsx  # Camada de texto rico com 16 fontes e acoplamento de traços
│   └── ...
├── hooks/                 # Auto-pan nas bordas, continuação automática de listas
├── i18n/                  # Dicionário bilíngue tipado (PT-BR e EN)
├── styles/                # Design system com variáveis CSS (Tema Claro / Escuro)
├── types/                 # Contratos TypeScript de Boards, Templates, Histórico e RichText
└── utils/                 # IndexedDB, storage, grafo de conexões, snap guides, geometria
```

---

## Tecnologias Utilizadas

- **Frontend:** React 18, TypeScript, Vite 6
- **Motor de Canvas:** `@excalidraw/excalidraw` v0.18
- **Ícones:** `lucide-react`
- **Exportação PDF:** `jspdf`
- **Persistência Local:** IndexedDB nativo + `localStorage`

---

## Como Rodar Localmente

```bash
# 1. Clone o repositório
git clone https://github.com/The-Jonas/Kairo.git
cd Kairo

# 2. Instale as dependências
npm install

# 3. Inicie o servidor de desenvolvimento
npm run dev
```

Acesse `http://localhost:5173/` no navegador.

Para gerar o build de produção com checagem de tipos TypeScript:

```bash
npm run build
```

---

## Atalhos Úteis

| Atalho | Ação |
| --- | --- |
| `V` / `H` | Selecionar / Mover câmera (Mão) |
| `N` / `T` / `S` / `P` / `F` / `K` / `C` | Nota adesiva / Texto / Formas / Desenho / Frame / Stickers / Comentário |
| `Ctrl + F` | Busca global no quadro |
| `Ctrl + G` / `Ctrl + Shift + G` | Agrupar / Desagrupar seleção (incluindo textos) |
| `Alt + Arrastar` | Duplicar rapidamente (ou corte espelhado em imagens) |
| `Shift + 1` | Enquadrar todo o conteúdo na tela |
| `Scroll` no `P` (ou `Alt + Scroll`) | Alternar entre caneta, marca-texto, Smart Drawing, borrachas e laço |
| `L` / `F` / `Esc` *(Apresentação)* | Ponteiro laser / Tela cheia / Sair da apresentação |
