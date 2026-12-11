import { reactions } from "./artReactions";
import { badges, marks, shapes } from "./artMarks";
import { work } from "./artWork";
import { food, nature } from "./artWorld";
import { toSvg } from "./svgKit";
import { status, team } from "./artWords";
import { animals } from "./artAnimals";
import { doodles, fun, hands, office, party, space } from "./artMore";
import { EMOJI_GROUPS } from "./emojis";

export type StickerLang = "pt" | "en";
export interface Sticker {
  id: string;
  pack: string;
  name: { pt: string; en: string };
  kw: string; // extra search keywords (both languages)
  art?: Record<StickerLang, string>; // raw inner SVG, absent for emoji stickers
  emoji?: string;
}
export interface StickerPack {
  id: string;
  name: { pt: string; en: string };
  icon: string; // sticker id used as the pack icon
  emoji?: boolean;
}

// [art key, pt, en, keywords]
type Row = [string, string, string, string];
function make(pack: string, art: (l: StickerLang) => Record<string, string>, rows: Row[]): Sticker[] {
  const en = art("en"); // sticker lettering is always English (global look); only names/search are bilingual
  return rows.map(([k, p, e, kw]) => ({
    id: `${pack}-${k}`, pack, name: { pt: p, en: e }, kw, art: { pt: en[k], en: en[k] },
  }));
}
const fixed = (rec: Record<string, string>) => () => rec;

const REACTIONS = make("reactions", fixed(reactions), [
  ["happy", "Feliz", "Happy", "sorriso smile alegre"],
  ["laugh", "Gargalhada", "Laughing", "rir lol haha"],
  ["love", "Apaixonado", "In love", "amor olhos coracao heart eyes"],
  ["starstruck", "Deslumbrado", "Starstruck", "estrela uau star"],
  ["cool", "Descolado", "Cool", "oculos sunglasses legal"],
  ["wow", "Uau", "Wow", "surpreso surprised"],
  ["sad", "Triste", "Sad", "chorar cry lagrima tear"],
  ["angry", "Bravo", "Angry", "raiva mad"],
  ["sleepy", "Sonolento", "Sleepy", "dormir sleep zzz cansado tired"],
  ["thinking", "Pensando", "Thinking", "duvida hmm"],
  ["wink", "Piscadinha", "Wink", "brincadeira playful lingua tongue"],
  ["party", "Festa", "Party", "comemorar celebrate aniversario birthday"],
  ["heart", "Coração", "Heart", "amor love"],
  ["thumbs", "Joinha", "Thumbs up", "curtir like aprovar ok"],
  ["fire", "Fogo", "Fire", "quente hot chama flame"],
  ["clap", "Palmas", "Clap", "aplauso applause parabens"],
  ["hundred", "Cem", "100", "nota perfeito perfect"],
  ["eyes", "Olhos", "Eyes", "olhar look ver"],
  ["starReact", "Estrela", "Star", "favorito favorite"],
]);
const MARKS = make("marks", fixed(marks), [
  ["arrow", "Seta", "Arrow", "apontar point direcao direction"],
  ["curvedArrow", "Seta curva", "Curved arrow", "apontar point"],
  ["loopArrow", "Seta em laço", "Loop arrow", "fluxo flow"],
  ["circle", "Círculo destaque", "Highlight circle", "marcar circulo"],
  ["underline", "Sublinhado", "Underline", "ondulado squiggle"],
  ["exclaim", "Exclamação", "Exclamation", "atencao attention alerta"],
  ["question", "Interrogação", "Question", "pergunta duvida ask"],
  ["check", "Certo", "Check", "ok feito done correto"],
  ["cross", "Errado", "Cross", "x nao no erro wrong"],
  ["sparkle", "Brilho", "Sparkle", "magia magic estrelinha"],
  ["burst", "Explosão", "Burst", "pow impacto"],
  ["bubble", "Balão de fala", "Speech bubble", "comentario comment chat"],
  ["pin", "Pino", "Pin", "local location mapa map"],
  ["bolt", "Raio", "Lightning", "energia energy rapido fast"],
  ["flag", "Bandeira", "Flag", "meta marco milestone"],
  ["bookmark", "Marcador", "Bookmark", "favorito salvar save"],
  ["tape", "Fita adesiva", "Tape", "washi"],
]);
const SHAPES = make("shapes", fixed(shapes), [
  ["star", "Estrela", "Star", "estrelinha"],
  ["blob", "Blob", "Blob", "mancha gota roxo"],
  ["gem", "Gema", "Gem", "diamante diamond joia"],
  ["zigzag", "Zigue-zague", "Zigzag", "linha line"],
  ["spiral", "Espiral", "Spiral", "hipnose"],
  ["ring", "Anel", "Ring", "donut circulo"],
  ["confetti", "Confete", "Confetti", "festa party"],
  ["triangle", "Triângulo feliz", "Happy triangle", "rosto face"],
  ["pill", "Pílula", "Pill", "remedio capsula"],
  ["cube", "Cubo", "Cube", "3d caixa box"],
  ["smileyCloud", "Nuvem sorridente", "Smiley cloud", "fofo cute"],
]);
const WORK = make("work", fixed(work), [
  ["bulb", "Ideia", "Idea", "lampada lightbulb insight"],
  ["rocket", "Foguete", "Rocket", "lancamento launch startup"],
  ["laptop", "Notebook", "Laptop", "computador computer"],
  ["gear", "Engrenagem", "Gear", "config settings processo process"],
  ["chart", "Gráfico", "Chart", "dados data metricas metrics"],
  ["target", "Alvo", "Target", "objetivo goal meta foco focus"],
  ["calendar", "Calendário", "Calendar", "data prazo date deadline"],
  ["mail", "E-mail", "Mail", "email carta mensagem message"],
  ["magnifier", "Lupa", "Magnifier", "buscar search zoom pesquisa"],
  ["key", "Chave", "Key", "acesso access senha"],
  ["lock", "Cadeado", "Lock", "seguranca security privado private"],
  ["checklist", "Checklist", "Checklist", "tarefas tasks todo lista list"],
  ["megaphone", "Megafone", "Megaphone", "anuncio announce"],
  ["clock", "Relógio", "Clock", "tempo time hora"],
  ["code", "Código", "Code", "programacao dev programming"],
  ["bug", "Bug", "Bug", "erro inseto defeito"],
  ["cloudUp", "Nuvem", "Cloud upload", "nuvem upload deploy"],
  ["puzzle", "Quebra-cabeça", "Puzzle", "peca piece integracao"],
  ["note", "Post-it", "Note", "nota lembrete reminder"],
]);
const BADGES = make("badges", (l) => badges(l), [
  ["ok", "OK", "OK", "aprovado"],
  ["done", "Feito", "Done", "pronto concluido finished"],
  ["new", "Novo", "New", "novidade"],
  ["wip", "Em curso", "WIP", "andamento progress trabalhando"],
  ["idea", "Ideia", "Idea", "lampada"],
  ["urgent", "Urgente", "Urgent", "prioridade priority importante"],
  ["approved", "Aprovado", "Approved", "ok"],
  ["draft", "Rascunho", "Draft", "esboco"],
  ["wowb", "Wow!", "Wow!", "uau"],
  ["fix", "Corrigir", "Fix", "consertar bug"],
  ["top", "Top", "Top", "melhor best"],
  ["love", "Amei", "Love", "amor"],
  ["medal", "Medalha", "Medal", "premio prize"],
  ["crown", "Coroa", "Crown", "rei king rainha queen"],
  ["seal", "Selo nº 1", "Number 1 seal", "primeiro first"],
  ["trophy", "Troféu", "Trophy", "campeao winner copa"],
]);
const FOOD = make("food", fixed(food), [
  ["coffee", "Café", "Coffee", "xicara cup bebida drink"],
  ["pizza", "Pizza", "Pizza", "fatia slice"],
  ["donut", "Rosquinha", "Donut", "doce sweet"],
  ["icecream", "Sorvete", "Ice cream", "gelado"],
  ["avocado", "Abacate", "Avocado", "fruta fruit"],
  ["cupcake", "Cupcake", "Cupcake", "bolo cake doce"],
  ["watermelon", "Melancia", "Watermelon", "fruta fruit verao summer"],
  ["burger", "Hambúrguer", "Burger", "lanche"],
  ["cherries", "Cerejas", "Cherries", "fruta fruit"],
]);
const NATURE = make("nature", fixed(nature), [
  ["sun", "Sol", "Sun", "dia day verao summer"],
  ["moon", "Lua", "Moon", "noite night"],
  ["cloud", "Nuvem", "Cloud", "tempo weather"],
  ["rainbow", "Arco-íris", "Rainbow", "cores colors"],
  ["flower", "Flor", "Flower", "planta plant"],
  ["tree", "Árvore", "Tree", "planta plant"],
  ["cactus", "Cacto", "Cactus", "planta plant deserto"],
  ["leaf", "Folha", "Leaf", "planta plant verde green"],
  ["drop", "Gota", "Drop", "agua water"],
  ["snowflake", "Floco de neve", "Snowflake", "frio cold inverno winter"],
  ["mountain", "Montanha", "Mountain", "viagem"],
  ["mushroom", "Cogumelo", "Mushroom", "fungo"],
  ["paw", "Patinha", "Paw", "pet animal cachorro gato dog cat"],
]);

const STATUS = make("status", fixed(status), [
  ["draft", "Rascunho", "Draft", "esboco wip"],
  ["review", "Em revisão", "Needs review", "revisar review"],
  ["quickWin", "Vitória rápida", "Quick win", "ganho facil"],
  ["blocked", "Bloqueado", "Blocked", "impedimento stop parado"],
  ["testing", "Testando", "Testing", "teste qa"],
  ["priority", "Alta prioridade", "High priority", "urgente importante"],
  ["decision", "Decisão pendente", "Decision needed", "decidir escolha"],
  ["launched", "Lançado", "Launched", "foguete deploy release"],
  ["delayed", "Atrasado", "Delayed", "atraso prazo late"],
  ["backlog", "Backlog", "Backlog", "fila pendente"],
  ["tbd", "A definir", "TBD", "indefinido"],
  ["nextStep", "Próximo passo", "Next step", "seguir proximo"],
  ["deprioritized", "Despriorizado", "Deprioritized", "baixa prioridade low"],
  ["milestone", "Marco", "Milestone", "entrega meta"],
  ["dependency", "Dependência", "Dependency", "depende bloqueio"],
  ["rec", "Gravando", "Recording", "rec video gravacao"],
  ["outdated", "Desatualizado", "Outdated", "velho antigo old"],
  ["recommended", "Recomendado", "Recommended", "sugerido estrela"],
  ["onHold", "Em espera", "On hold", "pausado pause"],
  ["inReview", "Em análise", "In review", "carimbo stamp"],
  ["doneStamp", "Concluído", "Completed", "feito done carimbo stamp"],
]);
const TEAM = make("team", fixed(team), [
  ["shipIt", "Bora lançar", "Ship it", "lancar deploy"],
  ["newBurst", "Novo!", "New!", "novidade"],
  ["urgent", "Urgente", "Urgent", "pressa asap"],
  ["start", "Início", "Start", "comeco placa"],
  ["end", "Fim", "End", "final placa"],
  ["doThis", "Faça isso", "Do this", "tarefa seta"],
  ["fixThis", "Conserta isso", "Fix this", "corrigir caneca"],
  ["genius", "Gênio", "Genius", "ideia lampada"],
  ["dreamTeam", "Time dos sonhos", "Dream team", "equipe coroa"],
  ["quickBreak", "Pausa rápida", "Quick break", "cafe intervalo"],
  ["nailedIt", "Arrasou", "Nailed it", "mandou bem sucesso"],
  ["wdyt", "O que acha?", "WDYT?", "opiniao pergunta"],
  ["shoutOut", "Valeu, time!", "Shout out", "agradecer reconhecimento"],
  ["needFeedback", "Preciso de feedback", "Need feedback", "opiniao comentario"],
  ["secret", "Segredo", "Secret", "confidencial"],
  ["thanks", "Obrigado", "Thanks", "agradecer valeu"],
  ["help", "Socorro", "Help", "ajuda boia"],
  ["letsGo", "Bora!", "Let's go!", "vamos animo"],
  ["greatIdea", "Boa ideia", "Great idea", "ideia nuvem"],
  ["oops", "Ops!", "Oops!", "erro"],
  ["yes", "Sim!", "Yes!", "ok concordo"],
  ["nope", "Não!", "Nope", "nao discordo"],
  ["meeting", "Reunião", "Meeting", "call encontro"],
  ["lunch", "Almoço", "Lunch", "comida intervalo"],
  ["brb", "Já volto", "BRB", "ausente away"],
  ["focus", "Modo foco", "Focus mode", "concentracao alvo"],
  ["congrats", "Parabéns", "Congrats", "comemorar festa"],
  ["wow", "Wow!", "Wow!", "uau"],
  ["ok", "Fechado!", "Deal!", "combinado acordo"],
  ["hot", "Top demais", "So good", "otimo sol"],
]);
const ANIMALS = make("animals", fixed(animals), [
  ["cat", "Gato", "Cat", "gatinho pet"],
  ["dog", "Cachorro", "Dog", "cao pet"],
  ["bunny", "Coelho", "Bunny", "coelhinho"],
  ["bear", "Urso", "Bear", "ursinho"],
  ["panda", "Panda", "Panda", "urso"],
  ["fox", "Raposa", "Fox", ""],
  ["frog", "Sapo", "Frog", "ra"],
  ["owl", "Coruja", "Owl", "sabio"],
  ["penguin", "Pinguim", "Penguin", "frio"],
  ["chick", "Pintinho", "Chick", "passaro bird"],
  ["pig", "Porquinho", "Pig", "porco"],
  ["mouse", "Ratinho", "Mouse", "rato"],
  ["whale", "Baleia", "Whale", "mar sea"],
  ["octopus", "Polvo", "Octopus", "mar sea"],
  ["unicorn", "Unicórnio", "Unicorn", "magia"],
  ["ladybug", "Joaninha", "Ladybug", "inseto"],
  ["snail", "Caracol", "Snail", "lento slow"],
  ["bee", "Abelha", "Bee", "inseto"],
]);
const OFFICE = make("office", (l) => office(l), [
  ["chair", "Cadeira", "Chair", "escritorio"],
  ["bossMug", "Caneca do chefe", "Boss mug", "cafe chefe"],
  ["highlighter", "Marca-texto", "Highlighter", "caneta"],
  ["idBadge", "Crachá", "ID badge", "identificacao"],
  ["pencilCup", "Porta-lápis", "Pencil cup", "lapis caneta"],
  ["plant", "Plantinha", "Plant", "vaso"],
  ["books", "Livros", "Books", "estudo leitura"],
  ["folder", "Pasta sigilosa", "Secret folder", "confidencial documento"],
  ["globe", "Globo", "Globe", "mundo world"],
  ["calculator", "Calculadora", "Calculator", "conta numeros"],
  ["paperclip", "Clipe", "Paperclip", "anexo attach"],
  ["scissors", "Tesoura", "Scissors", "cortar cut"],
  ["pushpin", "Tachinha", "Push pin", "alfinete fixar"],
  ["waterCooler", "Bebedouro", "Water cooler", "agua"],
]);
const DOODLES = make("doodles", fixed(doodles), [
  ["balloon", "Balão", "Balloon", "festa"],
  ["beanie", "Gorro", "Beanie", "touca"],
  ["egg", "Ovo frito", "Fried egg", "cafe da manha"],
  ["trafficGreen", "Sinal verde", "Green light", "semaforo go"],
  ["trafficYellow", "Sinal amarelo", "Yellow light", "semaforo atencao"],
  ["trafficRed", "Sinal vermelho", "Red light", "semaforo stop pare"],
  ["rainCloud", "Chuva", "Rain", "nuvem tempo"],
  ["skull", "Caveira", "Skull", "morto dead"],
  ["drink", "Copo", "Drink", "refri suco"],
  ["starEyes", "Estrelinha", "Star buddy", "estrela fofa"],
  ["sunCloud", "Sol e nuvem", "Sun & cloud", "tempo"],
  ["teaCup", "Xícara de chá", "Tea cup", "cha"],
  ["focusFrame", "Moldura de foco", "Focus frame", "enquadrar destaque"],
  ["cookie", "Cookie", "Cookie", "biscoito"],
  ["arrowDart", "Flecha", "Dart arrow", "seta"],
  ["pennantNo", "Flâmula", "Pennant", "bandeira"],
  ["rosette", "Roseta", "Rosette", "premio medalha"],
  ["flower", "Florzinha", "Little flower", "flor"],
]);
const PARTY = make("party", fixed(party), [
  ["gift", "Presente", "Gift", "aniversario"],
  ["popper", "Lança-confete", "Party popper", "festa"],
  ["cake", "Bolo", "Cake", "aniversario birthday"],
  ["balloons", "Balões", "Balloons", "festa"],
  ["fireworks", "Fogos", "Fireworks", "comemorar"],
  ["partyHat", "Chapéu de festa", "Party hat", "aniversario"],
  ["toast", "Brinde", "Cheers", "taca tim tim"],
  ["disco", "Globo de discoteca", "Disco ball", "festa danca"],
  ["candle", "Vela", "Candle", "aniversario"],
]);
const SPACE = make("space", fixed(space), [
  ["planet", "Planeta", "Planet", "saturno"],
  ["ufo", "Disco voador", "UFO", "ovni"],
  ["comet", "Cometa", "Comet", ""],
  ["alien", "Alienígena", "Alien", "et"],
  ["astronaut", "Capacete", "Astronaut helmet", "astronauta"],
  ["satellite", "Satélite", "Satellite", ""],
  ["stars", "Estrelas", "Stars", "ceu"],
  ["moonFace", "Lua sonhadora", "Dreamy moon", "noite"],
]);
const FUN = make("fun", fixed(fun), [
  ["gamepad", "Controle", "Gamepad", "jogo game"],
  ["dice", "Dado", "Dice", "jogo sorte"],
  ["headphones", "Fones", "Headphones", "musica"],
  ["note", "Nota musical", "Music note", "musica"],
  ["vinyl", "Vinil", "Vinyl", "disco musica"],
  ["camera", "Câmera", "Camera", "foto"],
  ["popcorn", "Pipoca", "Popcorn", "filme cinema"],
  ["puzzleHeart", "Coração quebra-cabeça", "Puzzle heart", "amor"],
  ["balloonDog", "Cachorro de balão", "Balloon dog", "festa"],
]);
const HANDS = make("hands", fixed(hands), [
  ["palm", "Mão aberta", "High five", "toca aqui palma"],
  ["thumbsDown", "Negativo", "Thumbs down", "nao curti dislike"],
  ["peace", "Paz", "Peace", "vitoria"],
  ["point", "Apontar", "Point", "dedo seta"],
  ["fist", "Soco", "Fist", "forca power"],
  ["wave", "Tchau", "Wave", "oi ola hello"],
]);

const cp = (e: string) => Array.from(e).map((c) => c.codePointAt(0)!.toString(16)).join("-");
// Emojis are image stickers too (see emojiPng), so the held ghost and the placed element match exactly.
const EMOJIS: Sticker[] = EMOJI_GROUPS.flatMap((g) =>
  g.list.split(/\s+/).filter(Boolean).map((emoji): Sticker => {
    return { id: `emoji-${cp(emoji)}`, pack: `emoji-${g.id}`, name: { pt: emoji, en: emoji }, kw: `${emoji} ${g.name.pt} ${g.name.en} ${g.kw}`, emoji };
  })
).filter((s, i, all) => all.findIndex((o) => o.id === s.id) === i); // a few emoji sit in two groups

export const STICKERS: Sticker[] = [
  ...REACTIONS, ...STATUS, ...TEAM, ...MARKS, ...SHAPES, ...WORK, ...OFFICE, ...BADGES, ...ANIMALS,
  ...DOODLES, ...PARTY, ...HANDS, ...FOOD, ...NATURE, ...SPACE, ...FUN, ...EMOJIS,
];

export const PACKS: StickerPack[] = [
  { id: "reactions", name: { pt: "Reações", en: "Reactions" }, icon: "reactions-happy" },
  { id: "status", name: { pt: "Status de tarefas", en: "Task status" }, icon: "status-launched" },
  { id: "team", name: { pt: "Time", en: "Team vibes" }, icon: "team-newBurst" },
  { id: "hands", name: { pt: "Mãos", en: "Hands" }, icon: "hands-palm" },
  { id: "marks", name: { pt: "Setas e destaques", en: "Arrows & highlights" }, icon: "marks-curvedArrow" },
  { id: "shapes", name: { pt: "Formas divertidas", en: "Fun shapes" }, icon: "shapes-blob" },
  { id: "work", name: { pt: "Trabalho e tecnologia", en: "Work & tech" }, icon: "work-rocket" },
  { id: "office", name: { pt: "Escritório", en: "Office" }, icon: "office-plant" },
  { id: "animals", name: { pt: "Bichinhos", en: "Critters" }, icon: "animals-cat" },
  { id: "doodles", name: { pt: "Rabiscos", en: "Doodles" }, icon: "doodles-balloon" },
  { id: "party", name: { pt: "Festa", en: "Party" }, icon: "party-gift" },
  { id: "badges", name: { pt: "Selos e badges", en: "Badges & seals" }, icon: "badges-medal" },
  { id: "food", name: { pt: "Comida", en: "Food" }, icon: "food-donut" },
  { id: "nature", name: { pt: "Natureza", en: "Nature" }, icon: "nature-sun" },
  { id: "space", name: { pt: "Espaço", en: "Space" }, icon: "space-planet" },
  { id: "fun", name: { pt: "Diversão", en: "Play" }, icon: "fun-gamepad" },
  ...EMOJI_GROUPS.map((g) => ({ id: `emoji-${g.id}`, name: g.name, icon: `emoji-${cp(g.icon)}`, emoji: true })),
];

export const STICKER_BY_ID = new Map(STICKERS.map((s) => [s.id, s]));

const uriCache = new Map<string, string>();
export const EMOJI_FONT = `"Twemoji Country Flags", "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;

// Emoji become PNGs drawn on a canvas: unlike an SVG <img>, a canvas can use page web fonts (flag font),
// and it gets the same white sticker outline + soft shadow as the SVG stickers.
function emojiPng(emoji: string): string {
  const S = 200, fs = S * 0.76, R = 6.5;
  const glyph = document.createElement("canvas");
  glyph.width = glyph.height = S;
  const g = glyph.getContext("2d")!;
  g.font = `${fs}px ${EMOJI_FONT}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(emoji, S / 2, S / 2 + fs * 0.04);
  const sil = document.createElement("canvas");
  sil.width = sil.height = S;
  const si = sil.getContext("2d")!;
  for (let a = 0; a < 16; a++) si.drawImage(glyph, R * Math.cos((a * Math.PI) / 8), R * Math.sin((a * Math.PI) / 8));
  si.globalCompositeOperation = "source-in";
  si.fillStyle = "#fff";
  si.fillRect(0, 0, S, S);
  const out = document.createElement("canvas");
  out.width = out.height = S;
  const o = out.getContext("2d")!;
  o.shadowColor = "rgba(15,23,42,.28)";
  o.shadowBlur = 6;
  o.shadowOffsetY = 4;
  o.drawImage(sil, 0, 0);
  o.shadowColor = "transparent";
  o.drawImage(glyph, 0, 0);
  return out.toDataURL("image/png");
}

export function stickerDataUrl(s: Sticker, lang: StickerLang): string {
  const key = `${s.id}:${lang}`;
  let u = uriCache.get(key);
  if (!u) {
    // Excalidraw decodes image data URLs as base64, so plain percent-encoding would throw.
    u = s.emoji
      ? emojiPng(s.emoji)
      : `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(toSvg(s.art![lang]))))}`;
    uriCache.set(key, u);
  }
  return u;
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export function searchStickers(q: string): Sticker[] {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return STICKERS.filter((s) => {
    const hay = norm(`${s.name.pt} ${s.name.en} ${s.kw}`);
    return terms.every((t) => hay.includes(t));
  });
}
