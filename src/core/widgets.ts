export type HomeWidgetId =
  | 'news'
  | 'weather'
  | 'downloads'
  | 'fx'
  | 'nameday'
  | 'countdown'
  | 'recent'
  | 'clock'
  | 'calculator'
  | 'notes'
  | 'todo'
  | 'converter'
  | 'pomodoro'
  | 'calendar'
  | 'bookmarks'
  | 'reading-list'
  | 'translate'
  | 'privacy'
  | 'breathing'
  | 'stopwatch'
  | 'color'
  | 'habits'
  | 'snippets'
  | 'password'
  | 'decision';

export interface HomeWidgetDefinition {
  id: HomeWidgetId;
  title: string;
  description: string;
  defaultEnabled: boolean;
  category: 'info' | 'productivity' | 'tools' | 'browser';
}

export const HOME_WIDGET_REGISTRY: HomeWidgetDefinition[] = [
  {
    id: 'news',
    title: 'Hlavní zprávy',
    description: 'Nejnovější neutrální zprávy z více než 20 českých a vědeckých zdrojů.',
    defaultEnabled: true,
    category: 'info',
  },
  {
    id: 'weather',
    title: 'Počasí',
    description: 'Aktuální teplota a předpověď na 4 dny pro vaši polohu.',
    defaultEnabled: true,
    category: 'info',
  },
  {
    id: 'downloads',
    title: 'Stahování',
    description: 'Přehled právě stahovaných a posledních uložených souborů.',
    defaultEnabled: true,
    category: 'browser',
  },
  {
    id: 'fx',
    title: 'Kurzy měn (ČNB)',
    description: 'Oficiální denní kurzy EUR, USD, GBP a rychlý převod na Kč.',
    defaultEnabled: false,
    category: 'tools',
  },
  {
    id: 'nameday',
    title: 'Svátek a den',
    description: 'Dnešní český svátek, číslo týdne a průběh roku.',
    defaultEnabled: false,
    category: 'info',
  },
  {
    id: 'countdown',
    title: 'Odpočet události',
    description: 'Vlastní odpočet dnů do dovolené, zkoušky nebo svátků.',
    defaultEnabled: false,
    category: 'productivity',
  },
  {
    id: 'recent',
    title: 'Poslední navštívené',
    description: 'Rychlý návrat na naposledy otevřené weby s ikonami.',
    defaultEnabled: false,
    category: 'browser',
  },
  {
    id: 'clock',
    title: 'Hodiny a světový čas',
    description: 'Aktuální čas, datum a přehled dalších světových metropolí.',
    defaultEnabled: false,
    category: 'info',
  },
  {
    id: 'calculator',
    title: 'Kalkulačka',
    description: 'Rychlé výpočty přímo na domovské obrazovce.',
    defaultEnabled: false,
    category: 'tools',
  },
  {
    id: 'notes',
    title: 'Rychlé poznámky',
    description: 'Jednoduchý blok, který se automaticky ukládá v prohlížeči.',
    defaultEnabled: false,
    category: 'productivity',
  },
  {
    id: 'todo',
    title: 'Úkoly',
    description: 'Denní seznam věcí k vyřízení s odškrtáváním.',
    defaultEnabled: false,
    category: 'productivity',
  },
  {
    id: 'converter',
    title: 'Převodník jednotek',
    description: 'Délka, hmotnost, teplota a data během sekundy.',
    defaultEnabled: false,
    category: 'tools',
  },
  {
    id: 'pomodoro',
    title: 'Soustředění',
    description: 'Časovač 25 minut pro klidnou práci bez rušení.',
    defaultEnabled: false,
    category: 'productivity',
  },
  {
    id: 'calendar',
    title: 'Kalendář',
    description: 'Nejbližší naplánované události z Raven Kalendáře.',
    defaultEnabled: false,
    category: 'productivity',
  },
  {
    id: 'bookmarks',
    title: 'Záložky',
    description: 'Rychlý přístup k posledním uloženým stránkám.',
    defaultEnabled: false,
    category: 'browser',
  },
  {
    id: 'reading-list',
    title: 'Seznam ke čtení',
    description: 'Články a odkazy uložené na později.',
    defaultEnabled: false,
    category: 'browser',
  },
  {
    id: 'translate',
    title: 'Rychlý překlad',
    description: 'Okamžitý překlad krátkých frází přímo z plochy.',
    defaultEnabled: false,
    category: 'tools',
  },
  {
    id: 'privacy',
    title: 'Ochrana soukromí',
    description: 'Přehled zablokovaných trackerů a očištěných odkazů.',
    defaultEnabled: false,
    category: 'browser',
  },
  {
    id: 'breathing',
    title: 'Dechová pauza 4-7-8',
    description: 'Krátký animovaný průvodce dechem pro zklidnění během dne.',
    defaultEnabled: false,
    category: 'productivity',
  },
  {
    id: 'stopwatch',
    title: 'Stopky s mezičasy',
    description: 'Přesné stopky na setiny sekundy s ukládáním kol.',
    defaultEnabled: false,
    category: 'tools',
  },
  {
    id: 'color',
    title: 'Barevná paleta',
    description: 'HEX/RGB převodník, harmonická paleta a kontrast WCAG.',
    defaultEnabled: false,
    category: 'tools',
  },
  {
    id: 'habits',
    title: 'Denní návyky',
    description: 'Odškrtávání návyků, týdenní přehled a počítadlo série.',
    defaultEnabled: false,
    category: 'productivity',
  },
  {
    id: 'snippets',
    title: 'Rychlé úryvky',
    description: 'Uložené texty, podpisy a odpovědi ke zkopírování na jedno kliknutí.',
    defaultEnabled: false,
    category: 'productivity',
  },
  {
    id: 'password',
    title: 'Generátor hesel',
    description: 'Okamžité bezpečné heslo s kopírováním na jedno kliknutí.',
    defaultEnabled: false,
    category: 'tools',
  },
  {
    id: 'decision',
    title: 'Kostka a rozhodovač',
    description: 'Hod kostkou D6/D20, hod mincí a náhodný výběr z možností.',
    defaultEnabled: false,
    category: 'tools',
  },
];

export const DEFAULT_HOME_WIDGETS: HomeWidgetId[] = ['news', 'weather', 'downloads'];

const VALID_IDS = new Set<HomeWidgetId>(HOME_WIDGET_REGISTRY.map((w) => w.id));

export function normalizeWidgetList(ids?: string[] | null): HomeWidgetId[] {
  if (!Array.isArray(ids)) return [...DEFAULT_HOME_WIDGETS];
  const unique: HomeWidgetId[] = [];
  for (const raw of ids) {
    if (VALID_IDS.has(raw as HomeWidgetId) && !unique.includes(raw as HomeWidgetId)) {
      unique.push(raw as HomeWidgetId);
    }
  }
  return unique;
}

export function addWidget(list: HomeWidgetId[], id: HomeWidgetId): HomeWidgetId[] {
  if (!VALID_IDS.has(id) || list.includes(id)) return list;
  return [...list, id];
}

export function removeWidget(list: HomeWidgetId[], id: HomeWidgetId): HomeWidgetId[] {
  return list.filter((item) => item !== id);
}

export function moveWidget(list: HomeWidgetId[], id: HomeWidgetId, direction: 'left' | 'right'): HomeWidgetId[] {
  const idx = list.indexOf(id);
  if (idx === -1) return list;
  const target = direction === 'left' ? idx - 1 : idx + 1;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  const [moved] = next.splice(idx, 1);
  next.splice(target, 0, moved);
  return next;
}
