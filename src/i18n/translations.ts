import type { Language } from "../types/kairo";

export interface TranslationDictionary {
  appTagline: string;
  untitledBoard: string;
  savedLocally: string;
  menu: {
    board: string;
    newBoard: string;
    newBoardConfirm: string;
    openFile: string;
    saveKairo: string;
    exportPdf: string;
    exportPng: string;
    backgroundColor: string;
    gridStyle: string;
    gridNone: string;
    gridLines: string;
    gridDots: string;
    toolbarPosition: string;
    posLeft: string;
    posRight: string;
    posTop: string;
    posBottom: string;
    language: string;
    preferences: string;
    view: string;
    resetZoom: string;
    zoomIn: string;
    zoomOut: string;
    showDescriptions: string;
    clearBoard: string;
    clearBoardConfirm: string;
  };
  tools: {
    select: { name: string; desc: string };
    insert: { name: string; desc: string };
    templates: { name: string; desc: string };
    sticky: { name: string; desc: string };
    text: { name: string; desc: string };
    shapes: { name: string; desc: string };
    draw: { name: string; desc: string };
    frame: { name: string; desc: string };
    stickers: { name: string; desc: string };
    comment: { name: string; desc: string };
    undo: { name: string; desc: string };
    redo: { name: string; desc: string };
  };
  draw: {
    pencil: string;
    pen: string;
    crayon: string;
    highlighter: string;
    eraser: string;
    strokeWidth: string;
    color: string;
  };
  shapes: {
    rectangle: string;
    ellipse: string;
    diamond: string;
    arrow: string;
    line: string;
  };
  frames: {
    title: string;
    freeFrame: string;
    desktop169: string;
    slide43: string;
    mobile: string;
    a4: string;
  };
  insertBlocks: {
    title: string;
    kanban: { name: string; desc: string };
    table: { name: string; desc: string };
    timeline: { name: string; desc: string };
    matrix: { name: string; desc: string };
    prototype: { name: string; desc: string };
    document: { name: string; desc: string };
    slides: { name: string; desc: string };
    diagram: { name: string; desc: string };
  };
  templatesModal: {
    title: string;
    searchPlaceholder: string;
    all: string;
    useTemplate: string;
    replaceBoard: string;
    addToBoard: string;
    categories: {
      all: string;
      agile: string;
      design: string;
      strategy: string;
      planning: string;
    };
  };
  comments: {
    clickToPlace: string;
    placeholder: string;
    save: string;
    cancel: string;
    delete: string;
    resolve: string;
    authorDefault: string;
  };
  sticky: {
    title: string;
    placeholder: string;
  };
  stickers: {
    title: string;
  };
  elementBar: {
    font: string;
    fontSize: string;
    textColor: string;
    strokeColor: string;
    fillColor: string;
    transparent: string;
    alignLeft: string;
    alignCenter: string;
    alignRight: string;
    strokeWidth: string;
    strokeStyle: string;
    solid: string;
    dashed: string;
    dotted: string;
    opacity: string;
    sendToBack: string;
    sendBackward: string;
    bringForward: string;
    bringToFront: string;
    delete: string;
    fonts: {
      sans: string;
      hand: string;
      bold: string;
      mono: string;
      classic: string;
    };
  };
  status: {
    exportedPdf: string;
    exportedPng: string;
    savedKairo: string;
    loadedKairo: string;
    loadError: string;
    templateApplied: string;
    blockInserted: string;
  };
}

export const translations: Record<Language, TranslationDictionary> = {
  "pt-BR": {
    appTagline: "Quadro infinito & protótipos",
    untitledBoard: "Quadro sem título",
    savedLocally: "Salvo localmente",
    menu: {
      board: "Board",
      newBoard: "Novo board",
      newBoardConfirm: "Criar um novo board em branco? O conteúdo atual será substituído (salve em .kairo antes se quiser guardar).",
      openFile: "Importar arquivo (.kairo)",
      saveKairo: "Salvar como .kairo",
      exportPdf: "Exportar em PDF",
      exportPng: "Exportar em PNG",
      backgroundColor: "Cor de fundo",
      gridStyle: "Grade do fundo",
      gridNone: "Sem grade",
      gridLines: "Grade com linhas",
      gridDots: "Grade com pontos",
      toolbarPosition: "Posição da barra",
      posLeft: "Esquerda",
      posRight: "Direita",
      posTop: "Em cima",
      posBottom: "Embaixo",
      language: "Idioma",
      preferences: "Preferências",
      view: "Visualizar",
      resetZoom: "Zoom 100%",
      zoomIn: "Aumentar zoom",
      zoomOut: "Diminuir zoom",
      showDescriptions: "Mostrar dicas das ferramentas",
      clearBoard: "Limpar quadro",
      clearBoardConfirm: "Tem certeza que deseja limpar todos os elementos do quadro?",
    },
    tools: {
      select: {
        name: "Selecionar",
        desc: "Selecione um elemento ou arraste para selecionar uma área (V)",
      },
      insert: {
        name: "Inserir blocos",
        desc: "Adicione diagramas, tabelas, kanban, timeline, matriz, protótipos e slides",
      },
      templates: {
        name: "Templates",
        desc: "Escolha templates prontos para montar seu board rapidamente",
      },
      sticky: {
        name: "Nota adesiva",
        desc: "Adicione post-its coloridos para ideias rápidas",
      },
      text: {
        name: "Texto",
        desc: "Clique em qualquer lugar para escrever com cor, fonte e estilo (T)",
      },
      shapes: {
        name: "Formas e setas",
        desc: "Crie formas e conecte textos ou imagens coladas com Ctrl+V",
      },
      draw: {
        name: "Desenho livre",
        desc: "Lápis, caneta, giz, marcador, espessura e borracha (P)",
      },
      frame: {
        name: "Quadros (Frames)",
        desc: "Crie quadros em qualquer proporção de tela (16:9, Mobile, A4, livre)",
      },
      stickers: {
        name: "Stickers",
        desc: "Adicione stickers e ícones expressivos no seu quadro",
      },
      comment: {
        name: "Comentários",
        desc: "Clique no quadro para deixar um comentário fixado",
      },
      undo: {
        name: "Desfazer",
        desc: "Desfazer última alteração (Ctrl+Z)",
      },
      redo: {
        name: "Refazer",
        desc: "Refazer alteração (Ctrl+Y)",
      },
    },
    draw: {
      pencil: "Lápis",
      pen: "Caneta",
      crayon: "Giz de cera",
      highlighter: "Marcador",
      eraser: "Borracha",
      strokeWidth: "Espessura",
      color: "Cor",
    },
    shapes: {
      rectangle: "Retângulo",
      ellipse: "Elipse / Círculo",
      diamond: "Losango",
      arrow: "Seta / Conector",
      line: "Linha",
    },
    frames: {
      title: "Proporção do Quadro",
      freeFrame: "Quadro livre (arrastar)",
      desktop169: "Desktop 16:9 (1280×720)",
      slide43: "Slide 4:3 (960×720)",
      mobile: "Mobile (390×844)",
      a4: "Folha A4 (794×1123)",
    },
    insertBlocks: {
      title: "Inserir no quadro",
      kanban: { name: "Kanban", desc: "Colunas A Fazer, Fazendo e Feito" },
      table: { name: "Tabela", desc: "Grade 3×3 editável para organizar dados" },
      timeline: { name: "Timeline", desc: "Linha do tempo com marcos conectados" },
      matrix: { name: "Matriz 2×2", desc: "Quadrantes de impacto vs. esforço" },
      prototype: { name: "Protótipo Mobile", desc: "Wireframe de tela de aplicativo" },
      document: { name: "Documento", desc: "Bloco estruturado de notas e título" },
      slides: { name: "Slides", desc: "Conjunto de 2 quadros de apresentação" },
      diagram: { name: "Fluxograma", desc: "Início, decisão e etapas conectadas" },
    },
    templatesModal: {
      title: "Templates do Kairo",
      searchPlaceholder: "Pesquisar template por nome ou categoria...",
      all: "Todos",
      useTemplate: "Usar template",
      replaceBoard: "Substituir board",
      addToBoard: "Adicionar ao board",
      categories: {
        all: "Todos",
        agile: "Fluxos Ágeis",
        design: "Design & Protótipo",
        strategy: "Estratégia",
        planning: "Planejamento",
      },
    },
    comments: {
      clickToPlace: "Clique em qualquer ponto do quadro para adicionar um comentário",
      placeholder: "Escreva seu comentário...",
      save: "Salvar",
      cancel: "Cancelar",
      delete: "Excluir",
      resolve: "Resolver",
      authorDefault: "Você",
    },
    sticky: {
      title: "Cor da nota adesiva",
      placeholder: "Nova ideia...",
    },
    stickers: {
      title: "Escolher sticker",
    },
    elementBar: {
      font: "Fonte",
      fontSize: "Tamanho da fonte",
      textColor: "Cor do texto",
      strokeColor: "Cor da borda",
      fillColor: "Preenchimento",
      transparent: "Sem fundo",
      alignLeft: "Alinhar à esquerda",
      alignCenter: "Centralizar",
      alignRight: "Alinhar à direita",
      strokeWidth: "Espessura",
      strokeStyle: "Estilo da linha",
      solid: "Sólida",
      dashed: "Tracejada",
      dotted: "Pontilhada",
      opacity: "Opacidade",
      sendToBack: "Enviar para o fundo",
      sendBackward: "Recuar camada",
      bringForward: "Avançar camada",
      bringToFront: "Trazer para frente",
      delete: "Excluir elemento",
      fonts: {
        sans: "Sans (Limpa)",
        hand: "Manuscrita",
        bold: "Destaque (Negrito)",
        mono: "Mono / Código",
        classic: "Clássica",
      },
    },
    status: {
      exportedPdf: "PDF exportado com sucesso!",
      exportedPng: "PNG exportado com sucesso!",
      savedKairo: "Arquivo .kairo salvo!",
      loadedKairo: "Quadro .kairo carregado!",
      loadError: "Não foi possível ler este arquivo .kairo.",
      templateApplied: "Template inserido no quadro!",
      blockInserted: "Bloco inserido no quadro!",
    },
  },
  en: {
    appTagline: "Infinite canvas & prototyping",
    untitledBoard: "Untitled board",
    savedLocally: "Saved locally",
    menu: {
      board: "Board",
      newBoard: "New board",
      newBoardConfirm: "Create a blank board? Current content will be replaced (save as .kairo first if needed).",
      openFile: "Import file (.kairo)",
      saveKairo: "Save as .kairo",
      exportPdf: "Export as PDF",
      exportPng: "Export as PNG",
      backgroundColor: "Background color",
      gridStyle: "Background grid",
      gridNone: "No grid",
      gridLines: "Line grid",
      gridDots: "Dot grid",
      toolbarPosition: "Toolbar position",
      posLeft: "Left",
      posRight: "Right",
      posTop: "Top",
      posBottom: "Bottom",
      language: "Language",
      preferences: "Preferences",
      view: "View",
      resetZoom: "Zoom 100%",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      showDescriptions: "Show tool descriptions",
      clearBoard: "Clear board",
      clearBoardConfirm: "Are you sure you want to clear all elements from the board?",
    },
    tools: {
      select: {
        name: "Select",
        desc: "Click an element or drag to select an area (V)",
      },
      insert: {
        name: "Insert blocks",
        desc: "Add diagrams, tables, kanban, timeline, matrix, prototypes, and slides",
      },
      templates: {
        name: "Templates",
        desc: "Pick ready-made templates to kickstart your board",
      },
      sticky: {
        name: "Sticky note",
        desc: "Add colorful sticky notes for quick ideas",
      },
      text: {
        name: "Text",
        desc: "Click anywhere to write with color, font, and style (T)",
      },
      shapes: {
        name: "Shapes & arrows",
        desc: "Create shapes and connect text or pasted images (Ctrl+V)",
      },
      draw: {
        name: "Freehand draw",
        desc: "Pencil, pen, crayon, highlighter, stroke width, and eraser (P)",
      },
      frame: {
        name: "Frames",
        desc: "Create frames in any aspect ratio (16:9, Mobile, A4, freeform)",
      },
      stickers: {
        name: "Stickers",
        desc: "Place expressive stickers and icons onto your board",
      },
      comment: {
        name: "Comments",
        desc: "Click on the board to pin a comment",
      },
      undo: {
        name: "Undo",
        desc: "Undo last change (Ctrl+Z)",
      },
      redo: {
        name: "Redo",
        desc: "Redo change (Ctrl+Y)",
      },
    },
    draw: {
      pencil: "Pencil",
      pen: "Pen",
      crayon: "Crayon",
      highlighter: "Highlighter",
      eraser: "Eraser",
      strokeWidth: "Stroke width",
      color: "Color",
    },
    shapes: {
      rectangle: "Rectangle",
      ellipse: "Ellipse / Circle",
      diamond: "Diamond",
      arrow: "Arrow / Connector",
      line: "Line",
    },
    frames: {
      title: "Frame Aspect Ratio",
      freeFrame: "Freeform frame (drag)",
      desktop169: "Desktop 16:9 (1280×720)",
      slide43: "Slide 4:3 (960×720)",
      mobile: "Mobile (390×844)",
      a4: "A4 Page (794×1123)",
    },
    insertBlocks: {
      title: "Insert into board",
      kanban: { name: "Kanban", desc: "To Do, Doing, and Done columns" },
      table: { name: "Table", desc: "Editable 3×3 grid for structured data" },
      timeline: { name: "Timeline", desc: "Connected milestones along a line" },
      matrix: { name: "2×2 Matrix", desc: "Impact vs. effort quadrants" },
      prototype: { name: "Mobile Prototype", desc: "App screen wireframe mockup" },
      document: { name: "Document", desc: "Structured title and notes card" },
      slides: { name: "Slides", desc: "Pair of presentation slide frames" },
      diagram: { name: "Flowchart", desc: "Start, decision, and connected steps" },
    },
    templatesModal: {
      title: "Kairo Templates",
      searchPlaceholder: "Search templates by name or category...",
      all: "All",
      useTemplate: "Use template",
      replaceBoard: "Replace board",
      addToBoard: "Add to board",
      categories: {
        all: "All",
        agile: "Agile Workflows",
        design: "Design & Prototyping",
        strategy: "Strategy",
        planning: "Planning",
      },
    },
    comments: {
      clickToPlace: "Click anywhere on the board to place a comment",
      placeholder: "Write your comment...",
      save: "Save",
      cancel: "Cancel",
      delete: "Delete",
      resolve: "Resolve",
      authorDefault: "You",
    },
    sticky: {
      title: "Sticky note color",
      placeholder: "New idea...",
    },
    stickers: {
      title: "Pick a sticker",
    },
    elementBar: {
      font: "Font",
      fontSize: "Font size",
      textColor: "Text color",
      strokeColor: "Stroke color",
      fillColor: "Fill color",
      transparent: "No fill",
      alignLeft: "Align left",
      alignCenter: "Align center",
      alignRight: "Align right",
      strokeWidth: "Stroke width",
      strokeStyle: "Stroke style",
      solid: "Solid",
      dashed: "Dashed",
      dotted: "Dotted",
      opacity: "Opacity",
      sendToBack: "Send to back",
      sendBackward: "Send backward",
      bringForward: "Bring forward",
      bringToFront: "Bring to front",
      delete: "Delete element",
      fonts: {
        sans: "Sans (Clean)",
        hand: "Handwritten",
        bold: "Bold Display",
        mono: "Mono / Code",
        classic: "Classic",
      },
    },
    status: {
      exportedPdf: "PDF exported successfully!",
      exportedPng: "PNG exported successfully!",
      savedKairo: ".kairo file saved!",
      loadedKairo: ".kairo board loaded!",
      loadError: "Could not read this .kairo file.",
      templateApplied: "Template added to board!",
      blockInserted: "Block inserted into board!",
    },
  },
};
