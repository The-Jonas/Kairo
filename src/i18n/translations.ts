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
    boardTheme: string;
    themeSection: string;
    followSystemTheme: string;
    bgColorsSection: string;
    customColor: string;
    history: string;
    mainMenu: string;
    chooseIcon: string;
    iconEmojiTab: string;
    iconImageTab: string;
    searchEmoji: string;
    recentEmojis: string;
    captureFromBoard: string;
    captureHint: string;
    uploadIcon: string;
    removeIcon: string;
    bgColors: {
      white: string;
      lightGray: string;
      gray: string;
      darkGray: string;
      black: string;
      lightBlue: string;
      lilac: string;
      lightViolet: string;
      lightPink: string;
      lightYellow: string;
      lightGreen: string;
    };
    gridStyle: string;
    gridSize: string;
    gridNone: string;
    gridLines: string;
    gridDots: string;
    snapToGrid: string;
    showComments: string;
    objectDimensions: string;
    undoRedoControls: string;
    showConnectors: string;
    fullscreenMode: string;
    exitFullscreen: string;
    mouseOrTrackpad: string;
    inputAuto: string;
    inputMouse: string;
    inputTrackpad: string;
    alignObjects: string;
    appearance: string;
    toolbarPosition: string;
    toolbarSize: string;
    posLeft: string;
    posRight: string;
    posTop: string;
    posBottom: string;
    language: string;
    preferences: string;
    edit: string;
    exportMenu: string;
    duplicateBoard: string;
    saveAsTemplate: string;
    view: string;
    resetZoom: string;
    fitToScreen: string;
    minimap: string;
    zoomIn: string;
    zoomOut: string;
    showDescriptions: string;
    uiTheme: string;
    themeLight: string;
    themeDark: string;
    myBoards: string;
    clearBoard: string;
    clearBoardConfirm: string;
  };
  boardsDrawer: {
    title: string;
    searchPlaceholder: string;
    newBoard: string;
    allBoards: string;
    favorites: string;
    duplicate: string;
    delete: string;
    deleteConfirm: string;
    empty: string;
    elementsCount: string;
    copySuffix: string;
    rename: string;
    activeBadge: string;
    templates: string;
    importBoard: string;
    sortRecent: string;
    sortName: string;
    viewGrid: string;
    viewList: string;
    savedLocally: string;
    justNow: string;
    minsAgo: string;
    hoursAgo: string;
    daysAgo: string;
  };
  slides: {
    title: string;
    buttonTitle: string;
    slidePrefix: string;
    present: string;
    newSlide: string;
    addSlideHint: string;
    emptyTitle: string;
    emptyDesc: string;
    moveUp: string;
    moveDown: string;
    rename: string;
    delete: string;
    close: string;
    prevSlide: string;
    nextSlide: string;
    laser: string;
    fullscreen: string;
    exit: string;
  };
  historyDrawer: {
    title: string;
    saveCheckpoint: string;
    restore: string;
    restoredToast: string;
    savedToast: string;
    autoSnapshot: string;
    manualSnapshot: string;
    empty: string;
  };
  connectors: {
    dragOrClick: string;
    onlyArrow: string;
    addClueCard: string;
    addText: string;
    addSticky: string;
    addRect: string;
    addEllipse: string;
    addDiamond: string;
  };
  imageTools: {
    replace: string;
    download: string;
    crop: string;
    cropShortcutBadge: string;
    cropHint: string;
    flipH: string;
    addComment: string;
    originalSize: string;
    info: string;
    dimensions: string;
    naturalSize: string;
    fileType: string;
    applyCrop: string;
    cancelCrop: string;
    resetOriginal: string;
    mirrorCrop: string;
    mirrorCropHint: string;
    presetFree: string;
    presetCircle: string;
    presetSquare: string;
    presetPortrait: string;
    presetLandscape: string;
    presetWide: string;
    replaceDropPrefix: string;
    replaceSelectFile: string;
    replacePasteHint: string;
    replaceFromBoard: string;
    replaceFromUrl: string;
    replaceUrlPlaceholder: string;
    replaceUrlApply: string;
    replaceUrlError: string;
    replaceNoBoardImages: string;
  };
  tools: {
    select: { name: string; desc: string };
    hand: { name: string; desc: string };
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
    pen: string;
    highlighter: string;
    smart: string;
    smartDesc: string;
    eraser: string;
    eraserDesc: string;
    precisionEraser: string;
    precisionEraserDesc: string;
    eraserSize: string;
    strokeEraser: string;
    strokeEraserDesc: string;
    lasso: string;
    lassoDesc: string;
    strokeWidth: string;
    defaultColors: string;
    customColor: string;
    presetHint: string;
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
    clueCard: { name: string; desc: string };
    roomGrid: { name: string; desc: string };
    kanban: { name: string; desc: string };
    table: { name: string; desc: string };
    timeline: { name: string; desc: string };
    matrix: { name: string; desc: string };
    prototype: { name: string; desc: string };
    webWireframe: { name: string; desc: string };
    screenFlow: { name: string; desc: string };
    mindmap: { name: string; desc: string };
    retrospective: { name: string; desc: string };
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
    saveCurrentAsTemplate: string;
    templateNamePrompt: string;
    templateSavedToast: string;
    deleteTemplateConfirm: string;
    noCustomTemplates: string;
    categories: {
      all: string;
      mine: string;
      investigation: string;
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
    pad: string;
    padTitle: string;
    padHint: string;
    color: string;
    size: string;
    link: string;
    linkPrompt: string;
    alignLeft: string;
    alignCenter: string;
    alignRight: string;
    cornersRound: string;
    cornersSquare: string;
    format: string;
    bold: string;
    underline: string;
    strike: string;
    align: string;
    alignTop: string;
    alignMiddle: string;
    alignBottom: string;
    list: string;
    bullets: string;
    numbers: string;
    author: string;
    tag: string;
    tagPlaceholder: string;
    tagAdd: string;
    emoji: string;
    comment: string;
    shape: string;
    shapeSquare: string;
    shapeRect: string;
    defaultColors: string;
    customColors: string;
    addCustomColor: string;
    fontAuto: string;
    fontSize: string;
    sizeSmall: string;
    sizeMedium: string;
    sizeLarge: string;
  };
  stickers: {
    title: string;
    search: string;
    tabAll: string;
    tabStickers: string;
    tabEmojis: string;
    empty: string;
    holdHint: string;
    packs: string;
    recent: string;
  };
  elementBar: {
    convertTo: string;
    font: string;
    fontSize: string;
    bold: string;
    bulletList: string;
    numberedList: string;
    checkList: string;
    noList: string;
    listMenu: string;
    lineHeight: string;
    alignment: string;
    textHighlight: string;
    textBorder: string;
    toggleUppercase: string;
    addLink: string;
    linkPrompt: string;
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
    arrowStart: string;
    arrowEnd: string;
    swapEnds: string;
    lineType: string;
    typeShort: string;
    lineColor: string;
    moreOptions: string;
    layers: string;
    straight: string;
    elbow: string;
    curved: string;
    addArrowText: string;
    enterImage: string;
    arrowheadNone: string;
    arrowheadArrow: string;
    arrowheadTriangle: string;
    arrowheadTriangleOutline: string;
    arrowheadDot: string;
    arrowheadCircleOutline: string;
    arrowheadDiamond: string;
    arrowheadDiamondOutline: string;
    arrowheadBar: string;
    arrowheadCrowfoot: string;
    arrowheadCrowfootOne: string;
    arrowheadCrowfootOneOrMany: string;
    defaultColors: string;
    customColor: string;
    opacity: string;
    sendToBack: string;
    sendBackward: string;
    bringForward: string;
    bringToFront: string;
    duplicate: string;
    lock: string;
    unlock: string;
    clickToUnlock: string;
    group: string;
    ungroup: string;
    delete: string;
    fonts: {
      sans: string;
      hand: string;
      bold: string;
      mono: string;
      classic: string;
    };
  };
  investigation: {
    drawerTitle: string;
    newCardTitle: string;
    untitledCard: string;
    detailsBtn: string;
    openDetails: string;
    convertToCard: string;
    centerCard: string;
    titleLabel: string;
    titlePlaceholder: string;
    categoryLabel: string;
    statusLabel: string;
    codeLabel: string;
    codePlaceholder: string;
    copyCode: string;
    tagsLabel: string;
    tagPlaceholder: string;
    addTag: string;
    notesLabel: string;
    notesPlaceholder: string;
    hasNotes: string;
    spoilerToggle: string;
    revealSpoiler: string;
    hideSpoiler: string;
    connectionsLabel: string;
    noConnections: string;
    focusConnections: string;
    focusModeTitle: string;
    nodesCount: string;
    linksCount: string;
    depthDirect: string;
    depthChain: string;
    fitChain: string;
    exitFocus: string;
    categories: {
      clue: string;
      theory: string;
      room: string;
      code: string;
      suspect: string;
      item: string;
    };
    statuses: {
      open: string;
      investigating: string;
      confirmed: string;
      discarded: string;
    };
  };
  search: {
    buttonTitle: string;
    placeholder: string;
    scopeAll: string;
    scopeCards: string;
    scopeNotes: string;
    scopeText: string;
    scopeComments: string;
    allCategories: string;
    allStatuses: string;
    empty: string;
    keyboardHint: string;
  };
  inspector: {
    title: string;
    selectHint: string;
    collapse: string;
    expand: string;
    layerFront: string;
    layerBack: string;
    kindImage: string;
    kindCard: string;
    kindElement: string;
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
      boardTheme: "Tema do board",
      themeSection: "Tema",
      followSystemTheme: "Segue o modo claro ou escuro",
      bgColorsSection: "Cores de fundo",
      customColor: "Cor personalizada",
      history: "Histórico",
      mainMenu: "Menu principal",
      chooseIcon: "Escolha um ícone",
      iconEmojiTab: "Emoji",
      iconImageTab: "Imagem",
      searchEmoji: "Pesquisar emoji...",
      recentEmojis: "Recentes",
      captureFromBoard: "Capturar área do board",
      captureHint: "Arraste sobre o quadro para capturar o ícone • Esc para cancelar",
      uploadIcon: "Enviar imagem",
      removeIcon: "Remover ícone",
      bgColors: {
        white: "Branco",
        lightGray: "Cinza-claro (Padrão)",
        gray: "Cinza",
        darkGray: "Cinza-escuro",
        black: "Preto",
        lightBlue: "Azul-claro",
        lilac: "Lilás",
        lightViolet: "Violeta-claro",
        lightPink: "Rosa-claro",
        lightYellow: "Amarelo-claro",
        lightGreen: "Verde-claro",
      },
      gridStyle: "Grade do fundo",
      gridSize: "Espaçamento da grade",
      gridNone: "Sem grade",
      gridLines: "Grade com linhas",
      gridDots: "Grade com pontos",
      snapToGrid: "Ajustar à grade",
      showComments: "Comentários no board",
      objectDimensions: "Dimensões do objeto",
      undoRedoControls: "Controles desfazer/refazer",
      showConnectors: "Conectores de fluxos",
      fullscreenMode: "Modo de tela inteira",
      exitFullscreen: "Sair da tela inteira",
      mouseOrTrackpad: "Mouse ou trackpad",
      inputAuto: "Detecção automática",
      inputMouse: "Mouse",
      inputTrackpad: "Trackpad",
      alignObjects: "Alinhar objetos",
      appearance: "Aparência",
      toolbarPosition: "Posição da barra",
      toolbarSize: "Tamanho da barra",
      posLeft: "Esquerda",
      posRight: "Direita",
      posTop: "Em cima",
      posBottom: "Embaixo",
      language: "Idioma",
      preferences: "Preferências",
      edit: "Editar",
      exportMenu: "Exportar",
      duplicateBoard: "Duplicar board",
      saveAsTemplate: "Salvar como template",
      view: "Visualizar",
      resetZoom: "Zoom 100%",
      fitToScreen: "Enquadrar tudo (Shift+1)",
      zoomIn: "Aumentar zoom",
      zoomOut: "Diminuir zoom",
      minimap: "Minimapa",
      showDescriptions: "Mostrar dicas das ferramentas",
      uiTheme: "Tema da interface",
      themeLight: "Claro",
      themeDark: "Escuro",
      myBoards: "Meus boards",
      clearBoard: "Limpar quadro",
      clearBoardConfirm: "Tem certeza que deseja limpar todos os elementos do quadro?",
    },
    boardsDrawer: {
      title: "Meus Boards",
      searchPlaceholder: "Buscar board...",
      newBoard: "Novo board",
      allBoards: "Todos",
      favorites: "Favoritos",
      duplicate: "Duplicar",
      delete: "Excluir",
      deleteConfirm: "Excluir este board permanentemente?",
      empty: "Nenhum board encontrado.",
      elementsCount: "elementos",
      copySuffix: "(cópia)",
      rename: "Renomear",
      activeBadge: "Ativo",
      templates: "Templates",
      importBoard: "Importar",
      sortRecent: "Recentes",
      sortName: "A–Z",
      viewGrid: "Grade",
      viewList: "Lista",
      savedLocally: "Salvo localmente no navegador",
      justNow: "agora",
      minsAgo: "min atrás",
      hoursAgo: "h atrás",
      daysAgo: "d atrás",
    },
    slides: {
      title: "Slides",
      buttonTitle: "Slides e Apresentação",
      slidePrefix: "Slide",
      present: "Apresentar",
      newSlide: "Novo slide",
      addSlideHint: "Adicionar quadro 16:9 como próximo slide",
      emptyTitle: "Nenhum slide ainda",
      emptyDesc: "Clique em Novo slide ou crie Frames no quadro para montar sua apresentação.",
      moveUp: "Mover para cima",
      moveDown: "Mover para baixo",
      rename: "Renomear slide",
      delete: "Excluir slide",
      close: "Fechar painel",
      prevSlide: "Slide anterior (←)",
      nextSlide: "Próximo slide (→)",
      laser: "Ponteiro laser",
      fullscreen: "Tela cheia",
      exit: "Sair",
    },
    historyDrawer: {
      title: "Histórico do Board",
      saveCheckpoint: "Salvar versão agora",
      restore: "Restaurar",
      restoredToast: "Versão restaurada!",
      savedToast: "Versão salva no histórico!",
      autoSnapshot: "Salvamento automático",
      manualSnapshot: "Versão manual",
      empty: "Nenhuma versão salva ainda. Clique em 'Salvar versão agora' ou continue editando.",
    },
    connectors: {
      dragOrClick: "Arraste para conectar ou clique para criar seta",
      onlyArrow: "Só a seta",
      addClueCard: "Cartão de Pista",
      addText: "Texto",
      addSticky: "Nota adesiva",
      addRect: "Retângulo",
      addEllipse: "Elipse",
      addDiamond: "Losango",
    },
    imageTools: {
      replace: "Substituir imagem",
      download: "Baixar imagem",
      crop: "Mascarar e cortar",
      cropShortcutBadge: "Clique duas vezes na imagem",
      cropHint: "Arraste as bordas para cortar • Enter para aplicar",
      flipH: "Espelhar horizontalmente",
      addComment: "Adicionar comentário",
      originalSize: "Tamanho original",
      info: "Informações da imagem",
      dimensions: "No quadro",
      naturalSize: "Resolução original",
      fileType: "Formato",
      applyCrop: "Aplicar corte",
      cancelCrop: "Cancelar",
      resetOriginal: "Original",
      mirrorCrop: "Alt",
      mirrorCropHint: "Espelhar corte dos dois lados (segure Alt ou clique para travar)",
      presetFree: "Livre",
      presetCircle: "Círculo",
      presetSquare: "Quadrado 1:1",
      presetPortrait: "Retrato 3:4",
      presetLandscape: "Paisagem 4:3",
      presetWide: "Widescreen 16:9",
      replaceDropPrefix: "Solte uma imagem ou",
      replaceSelectFile: "selecione um arquivo",
      replacePasteHint: "ou cole com Ctrl+V",
      replaceFromBoard: "Substituir a partir do board",
      replaceFromUrl: "Carregar via URL",
      replaceUrlPlaceholder: "https://exemplo.com/imagem.png",
      replaceUrlApply: "Substituir",
      replaceUrlError: "Não foi possível carregar essa URL (verifique o link ou CORS).",
      replaceNoBoardImages: "Nenhuma outra imagem neste board.",
    },
    tools: {
      select: {
        name: "Selecionar",
        desc: "Selecione um elemento ou arraste para selecionar uma área (V)",
      },
      hand: {
        name: "Mover tela (Mão)",
        desc: "Arraste para navegar livremente pelo quadro infinito (H ou Espaço)",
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
        desc: "Caneta, marca-texto com 3 predefinições, Smart Drawing, borrachas e laço (P)",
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
      pen: "Caneta",
      highlighter: "Marca-texto",
      smart: "Smart Drawing",
      smartDesc: "Desenhe à mão livre e converta automaticamente em retângulo, círculo, losango ou linha",
      eraser: "Borracha geral (tudo)",
      eraserDesc: "Apaga tudo por onde passar: traços, imagens, formas e quadros (E)",
      precisionEraser: "Borracha de precisão",
      precisionEraserDesc: "Apaga só o trecho exato do traço sob o cursor (caneta e marca-texto)",
      eraserSize: "Tamanho da borracha",
      strokeEraser: "Borracha de caneta",
      strokeEraserDesc: "Apaga o traço inteiro de caneta ou marca-texto que tocar. Não mexe em imagens, formas nem quadros",
      lasso: "Laço",
      lassoDesc: "Circule livremente para selecionar apenas os traços e itens dentro da área",
      strokeWidth: "Espessura",
      defaultColors: "Cores padrão",
      customColor: "Cor personalizada",
      presetHint: "Clique novamente na bolinha ativa para editar cor e espessura",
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
      clueCard: { name: "Cartão de Pista (I)", desc: "Ficha com categoria, status, código, tags e dossiê" },
      roomGrid: { name: "Grade de Salas 3×3", desc: "Mapa modular de salas (A1–C3) para puzzles" },
      kanban: { name: "Kanban", desc: "Colunas A Fazer, Fazendo e Feito" },
      table: { name: "Tabela", desc: "Grade 3×3 editável para organizar dados" },
      timeline: { name: "Timeline", desc: "Linha do tempo com marcos conectados" },
      matrix: { name: "Matriz 2×2", desc: "Quadrantes de impacto vs. esforço" },
      prototype: { name: "Protótipo Mobile", desc: "Wireframe de tela de aplicativo" },
      webWireframe: { name: "Wireframe Web", desc: "Layout desktop com sidebar, topo e cards" },
      screenFlow: { name: "Fluxo de Telas", desc: "3 telas mobile conectadas por setas" },
      mindmap: { name: "Mapa Mental", desc: "Ideia central conectada a 4 ramificações" },
      retrospective: { name: "Retrospectiva", desc: "O que foi bem, melhorar e ações" },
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
      saveCurrentAsTemplate: "Salvar board atual como template",
      templateNamePrompt: "Nome do novo template:",
      templateSavedToast: "Template salvo na memória local!",
      deleteTemplateConfirm: "Excluir este template salvo?",
      noCustomTemplates: "Você ainda não salvou nenhum template. Clique em 'Salvar board atual como template' para criar o primeiro!",
      categories: {
        all: "Todos",
        mine: "Meus Templates",
        investigation: "Investigação & Puzzle",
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
      pad: "Bloco",
      padTitle: "Bloco de Notas\nAdesivas",
      padHint: "Arraste o bloco para tirar uma nota",
      color: "Cor da nota",
      size: "Tamanho da nota adesiva",
      link: "Inserir link",
      linkPrompt: "URL do link (vazio remove)",
      alignLeft: "Alinhar à esquerda",
      alignCenter: "Centralizar",
      alignRight: "Alinhar à direita",
      cornersRound: "Bordas arredondadas",
      cornersSquare: "Bordas quadradas",
      format: "Formatação do texto",
      bold: "Negrito",
      underline: "Sublinhado",
      strike: "Tachado",
      align: "Alinhamento",
      alignTop: "Alinhar ao topo",
      alignMiddle: "Centralizar na vertical",
      alignBottom: "Alinhar embaixo",
      list: "Lista",
      bullets: "Lista com pontos",
      numbers: "Lista numerada",
      author: "Mostrar autoria",
      tag: "Adicionar tag",
      tagPlaceholder: "Inserir tag...",
      tagAdd: "Adicionar",
      emoji: "Adicionar reação",
      comment: "Comentar",
      shape: "Formato da nota",
      shapeSquare: "Quadrado",
      shapeRect: "Retangular",
      defaultColors: "Cores padrão",
      customColors: "Cores personalizadas",
      addCustomColor: "Adicionar cor personalizada",
      fontAuto: "Auto",
      fontSize: "Tamanho da fonte",
      sizeSmall: "P",
      sizeMedium: "M",
      sizeLarge: "G",
    },
    stickers: {
      title: "Escolher sticker",
      search: "Pesquisar",
      tabAll: "Tudo",
      tabStickers: "Adesivos",
      tabEmojis: "Emojis",
      empty: "Nenhum sticker encontrado",
      holdHint: "Clique no quadro para colar · Esc cancela",
      packs: "Pacotes",
      recent: "Recentes",
    },
    elementBar: {
      convertTo: "Converter para",
      font: "Fonte",
      fontSize: "Tamanho da fonte",
      bold: "Negrito (Destaque)",
      bulletList: "Lista com marcadores (•)",
      numberedList: "Lista numerada (1. 2. 3.)",
      checkList: "Checklist (☐)",
      noList: "Sem lista",
      listMenu: "Listas e marcadores",
      lineHeight: "Altura da linha",
      alignment: "Alinhamento",
      textHighlight: "Realçar / fundo do texto",
      textBorder: "Borda do texto",
      toggleUppercase: "Alternar MAIÚSCULAS",
      addLink: "Adicionar / editar link",
      linkPrompt: "Cole a URL do link (deixe vazio para remover):",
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
      arrowStart: "Início da linha",
      arrowEnd: "Fim da linha",
      swapEnds: "Trocar extremidades",
      lineType: "Tipo de linha",
      typeShort: "Tipo",
      lineColor: "Cor da linha",
      moreOptions: "Mais opções",
      layers: "Camadas",
      straight: "Reta",
      elbow: "Cotovelo (90°)",
      curved: "Curva",
      addArrowText: "Adicionar texto na seta",
      enterImage: "Entrar na imagem (apontar para um ponto dentro dela)",
      arrowheadNone: "Nenhum",
      arrowheadArrow: "Seta",
      arrowheadTriangle: "Triângulo",
      arrowheadTriangleOutline: "Triângulo vazado",
      arrowheadDot: "Ponto",
      arrowheadCircleOutline: "Círculo vazado",
      arrowheadDiamond: "Losango",
      arrowheadDiamondOutline: "Losango vazado",
      arrowheadBar: "Barra",
      arrowheadCrowfoot: "Muitos (Tridente)",
      arrowheadCrowfootOne: "Um (Dupla barra)",
      arrowheadCrowfootOneOrMany: "Um ou muitos",
      defaultColors: "Cores padrão",
      customColor: "Cor personalizada",
      opacity: "Opacidade",
      sendToBack: "Enviar para o fundo",
      sendBackward: "Recuar camada",
      bringForward: "Avançar camada",
      bringToFront: "Trazer para frente",
      duplicate: "Duplicar (Ctrl+D)",
      lock: "Bloquear posição",
      unlock: "Desbloquear",
      clickToUnlock: "Elemento bloqueado — clique para desbloquear",
      group: "Agrupar seleção",
      ungroup: "Desagrupar",
      delete: "Excluir elemento",
      fonts: {
        sans: "Sans (Limpa)",
        hand: "Manuscrita",
        bold: "Destaque (Negrito)",
        mono: "Mono / Código",
        classic: "Clássica",
      },
    },
    investigation: {
      drawerTitle: "Dossiê do Cartão",
      newCardTitle: "Nova Pista",
      untitledCard: "Sem título",
      detailsBtn: "Dossiê",
      openDetails: "Abrir painel de detalhes do cartão",
      convertToCard: "Transformar em Cartão de Pista",
      centerCard: "Centralizar no quadro",
      titleLabel: "Título",
      titlePlaceholder: "Ex.: Bilhete no Relógio, Sala B3...",
      categoryLabel: "Categoria",
      statusLabel: "Status",
      codeLabel: "Código / Coordenada / Senha",
      codePlaceholder: "Ex.: B3, 0415, MORSE...",
      copyCode: "Copiar código",
      tagsLabel: "Tags",
      tagPlaceholder: "Adicionar tag e apertar Enter...",
      addTag: "Adicionar tag",
      notesLabel: "Anotações & Dossiê",
      notesPlaceholder: "Transcrições, hipóteses, pistas relacionadas, detalhes descobertos...",
      hasNotes: "Contém anotações no dossiê",
      spoilerToggle: "Ocultar como Spoiler no quadro",
      revealSpoiler: "Spoiler · Revelar",
      hideSpoiler: "Ocultar",
      connectionsLabel: "Conexões",
      noConnections: "Nenhuma seta conectada. Puxe uma bolinha ao redor do cartão para ligá-lo a outras pistas.",
      focusConnections: "Focar conexões",
      focusModeTitle: "Foco de Conexões",
      nodesCount: "itens",
      linksCount: "conexões",
      depthDirect: "Diretos",
      depthChain: "Cadeia toda",
      fitChain: "Enquadrar",
      exitFocus: "Sair (Esc)",
      categories: {
        clue: "Pista",
        theory: "Teoria",
        room: "Sala",
        code: "Código",
        suspect: "Suspeito",
        item: "Item",
      },
      statuses: {
        open: "Aberto",
        investigating: "Em análise",
        confirmed: "Confirmado",
        discarded: "Descartado",
      },
    },
    search: {
      buttonTitle: "Buscar no quadro",
      placeholder: "Buscar pistas, códigos, salas, tags, textos ou comentários...",
      scopeAll: "Tudo",
      scopeCards: "Cartões",
      scopeNotes: "Notas",
      scopeText: "Textos",
      scopeComments: "Comentários",
      allCategories: "Todas categorias",
      allStatuses: "Todos status",
      empty: "Nenhum item encontrado neste quadro.",
      keyboardHint: "↑ ↓ navegar · Enter ir ao item · Esc fechar",
    },
    inspector: {
      title: "Camadas & Estilo",
      selectHint: "Selecione um item para editar",
      collapse: "Recolher painel",
      expand: "Expandir painel",
      layerFront: "Frente",
      layerBack: "Atrás",
      kindImage: "Imagem",
      kindCard: "Cartão de Pista",
      kindElement: "Elemento",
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
      boardTheme: "Board theme",
      themeSection: "Theme",
      followSystemTheme: "Follow light or dark mode",
      bgColorsSection: "Background colors",
      customColor: "Custom color",
      history: "History",
      mainMenu: "Main menu",
      chooseIcon: "Choose an icon",
      iconEmojiTab: "Emoji",
      iconImageTab: "Image",
      searchEmoji: "Search emoji...",
      recentEmojis: "Recent",
      captureFromBoard: "Capture area from board",
      captureHint: "Drag over the board to capture an icon • Esc to cancel",
      uploadIcon: "Upload image",
      removeIcon: "Remove icon",
      bgColors: {
        white: "White",
        lightGray: "Light gray (Default)",
        gray: "Gray",
        darkGray: "Dark gray",
        black: "Black",
        lightBlue: "Light blue",
        lilac: "Lilac",
        lightViolet: "Light violet",
        lightPink: "Light pink",
        lightYellow: "Light yellow",
        lightGreen: "Light green",
      },
      gridStyle: "Background grid",
      gridSize: "Grid spacing",
      gridNone: "No grid",
      gridLines: "Line grid",
      gridDots: "Dot grid",
      snapToGrid: "Snap to grid",
      showComments: "Comments on board",
      objectDimensions: "Object dimensions",
      undoRedoControls: "Undo/redo controls",
      showConnectors: "Flow connectors",
      fullscreenMode: "Fullscreen mode",
      exitFullscreen: "Exit fullscreen",
      mouseOrTrackpad: "Mouse or trackpad",
      inputAuto: "Auto-detect",
      inputMouse: "Mouse",
      inputTrackpad: "Trackpad",
      alignObjects: "Align objects",
      appearance: "Appearance",
      toolbarPosition: "Toolbar position",
      toolbarSize: "Toolbar size",
      posLeft: "Left",
      posRight: "Right",
      posTop: "Top",
      posBottom: "Bottom",
      language: "Language",
      preferences: "Preferences",
      edit: "Edit",
      exportMenu: "Export",
      duplicateBoard: "Duplicate board",
      saveAsTemplate: "Save as template",
      view: "View",
      resetZoom: "Zoom 100%",
      fitToScreen: "Fit to screen (Shift+1)",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      minimap: "Minimap",
      showDescriptions: "Show tool descriptions",
      uiTheme: "UI theme",
      themeLight: "Light",
      themeDark: "Dark",
      myBoards: "My boards",
      clearBoard: "Clear board",
      clearBoardConfirm: "Are you sure you want to clear all elements from the board?",
    },
    boardsDrawer: {
      title: "My Boards",
      searchPlaceholder: "Search boards...",
      newBoard: "New board",
      allBoards: "All",
      favorites: "Favorites",
      duplicate: "Duplicate",
      delete: "Delete",
      deleteConfirm: "Permanently delete this board?",
      empty: "No boards found.",
      elementsCount: "elements",
      copySuffix: "(copy)",
      rename: "Rename",
      activeBadge: "Active",
      templates: "Templates",
      importBoard: "Import",
      sortRecent: "Recent",
      sortName: "A–Z",
      viewGrid: "Grid",
      viewList: "List",
      savedLocally: "Saved locally in your browser",
      justNow: "just now",
      minsAgo: "m ago",
      hoursAgo: "h ago",
      daysAgo: "d ago",
    },
    slides: {
      title: "Slides",
      buttonTitle: "Slides & Presentation",
      slidePrefix: "Slide",
      present: "Present",
      newSlide: "New slide",
      addSlideHint: "Add a 16:9 frame as the next slide",
      emptyTitle: "No slides yet",
      emptyDesc: "Click New slide or create Frames on the board to build your presentation.",
      moveUp: "Move up",
      moveDown: "Move down",
      rename: "Rename slide",
      delete: "Delete slide",
      close: "Close panel",
      prevSlide: "Previous slide (←)",
      nextSlide: "Next slide (→)",
      laser: "Laser pointer",
      fullscreen: "Fullscreen",
      exit: "Exit",
    },
    historyDrawer: {
      title: "Board History",
      saveCheckpoint: "Save version now",
      restore: "Restore",
      restoredToast: "Version restored!",
      savedToast: "Version saved to history!",
      autoSnapshot: "Auto-saved version",
      manualSnapshot: "Manual checkpoint",
      empty: "No saved versions yet. Click 'Save version now' or keep editing.",
    },
    connectors: {
      dragOrClick: "Drag to connect or click to add arrow",
      onlyArrow: "Arrow only",
      addClueCard: "Clue Card",
      addText: "Text",
      addSticky: "Sticky note",
      addRect: "Rectangle",
      addEllipse: "Ellipse",
      addDiamond: "Diamond",
    },
    imageTools: {
      replace: "Replace image",
      download: "Download image",
      crop: "Mask and crop",
      cropShortcutBadge: "Double-click image",
      cropHint: "Drag handles to crop • Press Enter to apply",
      flipH: "Flip horizontally",
      addComment: "Add comment",
      originalSize: "Reset to original size",
      info: "Image info",
      dimensions: "On board",
      naturalSize: "Original resolution",
      fileType: "Format",
      applyCrop: "Apply crop",
      cancelCrop: "Cancel",
      resetOriginal: "Original",
      mirrorCrop: "Alt",
      mirrorCropHint: "Mirror crop on both sides (hold Alt or click to lock)",
      presetFree: "Free",
      presetCircle: "Circle",
      presetSquare: "Square 1:1",
      presetPortrait: "Portrait 3:4",
      presetLandscape: "Landscape 4:3",
      presetWide: "Widescreen 16:9",
      replaceDropPrefix: "Drop an image or",
      replaceSelectFile: "select a file",
      replacePasteHint: "or paste with Ctrl+V",
      replaceFromBoard: "Replace from board",
      replaceFromUrl: "Upload via URL",
      replaceUrlPlaceholder: "https://example.com/image.png",
      replaceUrlApply: "Replace",
      replaceUrlError: "Could not load this URL (check the link or CORS).",
      replaceNoBoardImages: "No other images on this board.",
    },
    tools: {
      select: {
        name: "Select",
        desc: "Click an element or drag to select an area (V)",
      },
      hand: {
        name: "Hand / Pan",
        desc: "Drag to pan freely around the infinite canvas (H or Space)",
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
        desc: "Pen, highlighter with 3 presets, Smart Drawing, erasers, and lasso (P)",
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
      pen: "Pen",
      highlighter: "Highlighter",
      smart: "Smart Drawing",
      smartDesc: "Sketch freehand and auto-convert into clean rectangles, circles, diamonds, or lines",
      eraser: "General eraser (everything)",
      eraserDesc: "Erases anything you touch: strokes, images, shapes and frames (E)",
      precisionEraser: "Precision eraser",
      precisionEraserDesc: "Erases only the exact part of a stroke under the cursor (pen and highlighter)",
      eraserSize: "Eraser size",
      strokeEraser: "Pen eraser",
      strokeEraserDesc: "Erases the whole pen or highlighter stroke you touch. Leaves images, shapes and frames alone",
      lasso: "Lasso select",
      lassoDesc: "Draw a freehand loop to select only the strokes and items inside",
      strokeWidth: "Thickness",
      defaultColors: "Default colors",
      customColor: "Custom color",
      presetHint: "Click the active dot again to customize color & thickness",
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
      clueCard: { name: "Clue Card (I)", desc: "Investigation card with category, status, code, tags & notes" },
      roomGrid: { name: "3×3 Room Grid", desc: "Modular puzzle room grid (A1–C3)" },
      kanban: { name: "Kanban", desc: "To Do, Doing, and Done columns" },
      table: { name: "Table", desc: "Editable 3×3 grid for structured data" },
      timeline: { name: "Timeline", desc: "Connected milestones along a line" },
      matrix: { name: "2×2 Matrix", desc: "Impact vs. effort quadrants" },
      prototype: { name: "Mobile Prototype", desc: "App screen wireframe mockup" },
      webWireframe: { name: "Web Wireframe", desc: "Desktop layout with sidebar, header & cards" },
      screenFlow: { name: "App Screen Flow", desc: "3 connected mobile prototype screens" },
      mindmap: { name: "Mind Map", desc: "Central topic connected to 4 branches" },
      retrospective: { name: "Retrospective", desc: "Went well, improve, and action items" },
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
      saveCurrentAsTemplate: "Save current board as template",
      templateNamePrompt: "Name for the new template:",
      templateSavedToast: "Template saved locally!",
      deleteTemplateConfirm: "Delete this saved template?",
      noCustomTemplates: "You haven't saved any templates yet. Click 'Save current board as template' to create your first one!",
      categories: {
        all: "All",
        mine: "My Templates",
        investigation: "Investigation & Puzzle",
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
      pad: "Pad",
      padTitle: "Sticky Notes\nPad",
      padHint: "Drag the pad to pull out a note",
      color: "Note color",
      size: "Sticky note size",
      link: "Insert link",
      linkPrompt: "Link URL (empty removes)",
      alignLeft: "Align left",
      alignCenter: "Align center",
      alignRight: "Align right",
      cornersRound: "Rounded corners",
      cornersSquare: "Square corners",
      format: "Text formatting",
      bold: "Bold",
      underline: "Underline",
      strike: "Strikethrough",
      align: "Alignment",
      alignTop: "Align top",
      alignMiddle: "Align middle",
      alignBottom: "Align bottom",
      list: "List",
      bullets: "Bulleted list",
      numbers: "Numbered list",
      author: "Show author",
      tag: "Add tag",
      tagPlaceholder: "Insert tag...",
      tagAdd: "Add",
      emoji: "Add reaction",
      comment: "Comment",
      shape: "Note shape",
      shapeSquare: "Square",
      shapeRect: "Rectangle",
      defaultColors: "Default colors",
      customColors: "Custom colors",
      addCustomColor: "Add custom color",
      fontAuto: "Auto",
      fontSize: "Font size",
      sizeSmall: "S",
      sizeMedium: "M",
      sizeLarge: "L",
    },
    stickers: {
      title: "Pick a sticker",
      search: "Search",
      tabAll: "All",
      tabStickers: "Stickers",
      tabEmojis: "Emojis",
      empty: "No stickers found",
      holdHint: "Click the board to stick it · Esc cancels",
      packs: "Packs",
      recent: "Recent",
    },
    elementBar: {
      convertTo: "Switch shape",
      font: "Font",
      fontSize: "Font size",
      bold: "Bold (Display)",
      bulletList: "Bulleted list (•)",
      numberedList: "Numbered list (1. 2. 3.)",
      checkList: "Checklist (☐)",
      noList: "No list",
      listMenu: "Lists",
      lineHeight: "Line height",
      alignment: "Alignment",
      textHighlight: "Text highlight / background",
      textBorder: "Text border",
      toggleUppercase: "Toggle UPPERCASE",
      addLink: "Add / edit link",
      linkPrompt: "Paste link URL (leave empty to remove):",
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
      arrowStart: "Line start",
      arrowEnd: "Line end",
      swapEnds: "Swap line ends",
      lineType: "Line type",
      typeShort: "Type",
      lineColor: "Line color",
      moreOptions: "More options",
      layers: "Layers",
      straight: "Straight",
      elbow: "Elbow (90°)",
      curved: "Curved",
      addArrowText: "Add label to arrow",
      enterImage: "Enter image (point at a spot inside it)",
      arrowheadNone: "None",
      arrowheadArrow: "Arrow",
      arrowheadTriangle: "Triangle",
      arrowheadTriangleOutline: "Triangle outline",
      arrowheadDot: "Dot",
      arrowheadCircleOutline: "Circle outline",
      arrowheadDiamond: "Diamond",
      arrowheadDiamondOutline: "Diamond outline",
      arrowheadBar: "Bar",
      arrowheadCrowfoot: "Many (Crow's foot)",
      arrowheadCrowfootOne: "One (Double bar)",
      arrowheadCrowfootOneOrMany: "One or many",
      defaultColors: "Default colors",
      customColor: "Custom color",
      opacity: "Opacity",
      sendToBack: "Send to back",
      sendBackward: "Send backward",
      bringForward: "Bring forward",
      bringToFront: "Bring to front",
      duplicate: "Duplicate (Ctrl+D)",
      lock: "Lock element",
      unlock: "Unlock element",
      clickToUnlock: "Locked element — click to unlock",
      group: "Group selection",
      ungroup: "Ungroup",
      delete: "Delete element",
      fonts: {
        sans: "Sans (Clean)",
        hand: "Handwritten",
        bold: "Bold Display",
        mono: "Mono / Code",
        classic: "Classic",
      },
    },
    investigation: {
      drawerTitle: "Card Dossier",
      newCardTitle: "New Clue",
      untitledCard: "Untitled",
      detailsBtn: "Dossier",
      openDetails: "Open card details panel",
      convertToCard: "Convert to Clue Card",
      centerCard: "Center on board",
      titleLabel: "Title",
      titlePlaceholder: "e.g. Clock Note, Room B3...",
      categoryLabel: "Category",
      statusLabel: "Status",
      codeLabel: "Code / Coordinate / Password",
      codePlaceholder: "e.g. B3, 0415, MORSE...",
      copyCode: "Copy code",
      tagsLabel: "Tags",
      tagPlaceholder: "Add tag and press Enter...",
      addTag: "Add tag",
      notesLabel: "Notes & Dossier",
      notesPlaceholder: "Transcripts, theories, related clues, discovered details...",
      hasNotes: "Has dossier notes",
      spoilerToggle: "Hide as Spoiler on board",
      revealSpoiler: "Spoiler · Reveal",
      hideSpoiler: "Hide",
      connectionsLabel: "Connections",
      noConnections: "No connected arrows yet. Drag a dot around this card to link it to other clues.",
      focusConnections: "Focus links",
      focusModeTitle: "Connection Focus",
      nodesCount: "items",
      linksCount: "links",
      depthDirect: "Direct",
      depthChain: "Full chain",
      fitChain: "Fit view",
      exitFocus: "Exit (Esc)",
      categories: {
        clue: "Clue",
        theory: "Theory",
        room: "Room",
        code: "Code",
        suspect: "Suspect",
        item: "Item",
      },
      statuses: {
        open: "Open",
        investigating: "Investigating",
        confirmed: "Confirmed",
        discarded: "Discarded",
      },
    },
    search: {
      buttonTitle: "Search board",
      placeholder: "Search clues, codes, rooms, tags, text, or comments...",
      scopeAll: "All",
      scopeCards: "Cards",
      scopeNotes: "Notes",
      scopeText: "Text",
      scopeComments: "Comments",
      allCategories: "All categories",
      allStatuses: "All statuses",
      empty: "No matching items on this board.",
      keyboardHint: "↑ ↓ navigate · Enter jump to item · Esc close",
    },
    inspector: {
      title: "Layers & Style",
      selectHint: "Select an item to edit",
      collapse: "Collapse panel",
      expand: "Expand panel",
      layerFront: "Front",
      layerBack: "Back",
      kindImage: "Image",
      kindCard: "Clue Card",
      kindElement: "Element",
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
