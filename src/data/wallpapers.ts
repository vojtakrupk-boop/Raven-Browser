type WallpaperId = string;
import twilightLakeImg from '../assets/images/raven_twilight_lake_1797070491748.jpg';
import alpineDawnImg from '../assets/images/wall_alpine_dawn_1797691365025.jpg';
import pragueDuskImg from '../assets/images/wall_prague_dusk_1797691365480.jpg';
import auroraBorealisImg from '../assets/images/wall_aurora_borealis_1797691365546.jpg';
import mistyForestImg from '../assets/images/wall_misty_forest_1797691364908.jpg';
import pacificCoastImg from '../assets/images/wall_pacific_coast_1797691365018.jpg';
import cosmicNebulaImg from '../assets/images/wall_cosmic_nebula_1797691367401.jpg';

export type WallpaperCategory = 'all' | 'photo' | 'gradient' | 'solid';

export interface WallpaperCatalogItem {
  id: WallpaperId;
  name: string;
  author: string;
  category: Exclude<WallpaperCategory, 'all'>;
  kind: 'builtin-lake' | 'photo' | 'gradient' | 'solid' | 'minimal';
  imageUrl?: string;
  cssBackground: string;
  tone: 'dark' | 'light';
}

export const WALLPAPER_CATEGORIES: Array<{ id: WallpaperCategory; label: string }> = [
  { id: 'all', label: 'Všechny' },
  { id: 'photo', label: 'Fotografie' },
  { id: 'gradient', label: 'Atmosféra' },
  { id: 'solid', label: 'Plné barvy' },
];

export const WALLPAPER_CATALOG: WallpaperCatalogItem[] = [
  {
    id: 'lake',
    name: 'Horské jezero',
    author: 'Raven Studio',
    category: 'photo',
    kind: 'builtin-lake',
    imageUrl: twilightLakeImg,
    cssBackground: 'linear-gradient(135deg, #0d1624 0%, #1c3147 50%, #3a4f66 100%)',
    tone: 'dark',
  },
  {
    id: 'alpine-dawn',
    name: 'Alpský úsvit',
    author: 'Raven Studio',
    category: 'photo',
    kind: 'photo',
    imageUrl: alpineDawnImg,
    cssBackground: 'linear-gradient(135deg, #1b2845 0%, #4b5d82 55%, #d49a89 100%)',
    tone: 'dark',
  },
  {
    id: 'prague-dusk',
    name: 'Pražský podvečer',
    author: 'Raven Studio',
    category: 'photo',
    kind: 'photo',
    imageUrl: pragueDuskImg,
    cssBackground: 'linear-gradient(135deg, #1a1f36 0%, #4c3b4d 50%, #b56b45 100%)',
    tone: 'dark',
  },
  {
    id: 'aurora-borealis',
    name: 'Polární záře',
    author: 'Raven Studio',
    category: 'photo',
    kind: 'photo',
    imageUrl: auroraBorealisImg,
    cssBackground: 'linear-gradient(135deg, #041c2c 0%, #0b4f4a 55%, #34d399 100%)',
    tone: 'dark',
  },
  {
    id: 'misty-forest',
    name: 'Mlžný les',
    author: 'Raven Studio',
    category: 'photo',
    kind: 'photo',
    imageUrl: mistyForestImg,
    cssBackground: 'linear-gradient(135deg, #0b1915 0%, #1f3b32 55%, #4d6b5e 100%)',
    tone: 'dark',
  },
  {
    id: 'pacific-coast',
    name: 'Pacifické pobřeží',
    author: 'Raven Studio',
    category: 'photo',
    kind: 'photo',
    imageUrl: pacificCoastImg,
    cssBackground: 'linear-gradient(135deg, #0c2340 0%, #1d5b79 55%, #80a8c2 100%)',
    tone: 'dark',
  },
  {
    id: 'cosmic-nebula',
    name: 'Hluboký vesmír',
    author: 'Raven Studio',
    category: 'photo',
    kind: 'photo',
    imageUrl: cosmicNebulaImg,
    cssBackground: 'linear-gradient(135deg, #060612 0%, #1e1338 55%, #432b6b 100%)',
    tone: 'dark',
  },

  // --- Atmospheric Gradients & Meshes (offline-safe, zero network failures) ---
  {
    id: 'mesh-aurora',
    name: 'Aurora Borealis',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 14% 20%, rgba(16,185,129,0.52) 0px, transparent 52%), radial-gradient(at 86% 18%, rgba(56,189,248,0.48) 0px, transparent 50%), radial-gradient(at 52% 86%, rgba(99,102,241,0.42) 0px, transparent 56%), linear-gradient(180deg, #071019 0%, #0b1526 100%)',
    tone: 'dark',
  },
  {
    id: 'mesh-twilight',
    name: 'Indigový soumrak',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 20% 20%, rgba(99,102,241,0.52) 0px, transparent 55%), radial-gradient(at 80% 78%, rgba(236,72,153,0.34) 0px, transparent 52%), linear-gradient(160deg, #0b0e24 0%, #131836 100%)',
    tone: 'dark',
  },
  {
    id: 'mesh-cobalt',
    name: 'Kobaltová vlna',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 18% 82%, rgba(37,99,235,0.5) 0px, transparent 54%), radial-gradient(at 84% 20%, rgba(14,165,233,0.4) 0px, transparent 48%), linear-gradient(165deg, #06101f 0%, #0d213d 100%)',
    tone: 'dark',
  },
  {
    id: 'mesh-midnight-rose',
    name: 'Půlnoční růže',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 22% 28%, rgba(225,29,72,0.38) 0px, transparent 52%), radial-gradient(at 78% 72%, rgba(124,58,237,0.42) 0px, transparent 54%), linear-gradient(170deg, #120916 0%, #1e1227 100%)',
    tone: 'dark',
  },
  {
    id: 'mesh-emerald-fog',
    name: 'Smaragdová mlha',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 30% 18%, rgba(16,185,129,0.4) 0px, transparent 52%), radial-gradient(at 75% 84%, rgba(20,184,166,0.32) 0px, transparent 56%), linear-gradient(165deg, #051613 0%, #0c2622 100%)',
    tone: 'dark',
  },
  {
    id: 'mesh-amber-dusk',
    name: 'Jantarový západ',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 76% 18%, rgba(245,158,11,0.42) 0px, transparent 50%), radial-gradient(at 22% 76%, rgba(234,88,12,0.35) 0px, transparent 54%), linear-gradient(165deg, #180f08 0%, #2c1810 100%)',
    tone: 'dark',
  },
  {
    id: 'mesh-fjord',
    name: 'Severský fjord',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 15% 18%, rgba(148,163,184,0.35) 0px, transparent 52%), radial-gradient(at 84% 78%, rgba(56,189,248,0.32) 0px, transparent 54%), linear-gradient(175deg, #0f172a 0%, #1e293b 100%)',
    tone: 'dark',
  },
  {
    id: 'mesh-nebula-soft',
    name: 'Mlhovina',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 24% 74%, rgba(139,92,246,0.48) 0px, transparent 50%), radial-gradient(at 78% 22%, rgba(59,130,246,0.45) 0px, transparent 52%), linear-gradient(160deg, #080814 0%, #151230 100%)',
    tone: 'dark',
  },
  {
    id: 'mesh-peach-glow',
    name: 'Broskvové ráno',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 20% 24%, rgba(251,146,60,0.4) 0px, transparent 52%), radial-gradient(at 82% 76%, rgba(244,114,182,0.34) 0px, transparent 54%), linear-gradient(160deg, #fff7ed 0%, #fce7f3 100%)',
    tone: 'light',
  },
  {
    id: 'mesh-morning-sky',
    name: 'Ranní obloha',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 16% 18%, rgba(56,189,248,0.35) 0px, transparent 54%), radial-gradient(at 82% 82%, rgba(129,140,248,0.28) 0px, transparent 54%), linear-gradient(180deg, #f0f9ff 0%, #e0e7ff 100%)',
    tone: 'light',
  },
  {
    id: 'mesh-mint-breeze',
    name: 'Mátový vánek',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 22% 20%, rgba(52,211,153,0.32) 0px, transparent 54%), radial-gradient(at 78% 78%, rgba(56,189,248,0.26) 0px, transparent 54%), linear-gradient(180deg, #ecfdf5 0%, #e0f2fe 100%)',
    tone: 'light',
  },
  {
    id: 'mesh-lavender',
    name: 'Levandule',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 24% 24%, rgba(167,139,250,0.35) 0px, transparent 55%), radial-gradient(at 80% 72%, rgba(244,114,182,0.24) 0px, transparent 54%), linear-gradient(180deg, #f5f3ff 0%, #fdf2f8 100%)',
    tone: 'light',
  },
  {
    id: 'mesh-sand-dune',
    name: 'Písečná duna',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 75% 24%, rgba(251,191,36,0.28) 0px, transparent 52%), radial-gradient(at 20% 80%, rgba(217,119,6,0.2) 0px, transparent 52%), linear-gradient(180deg, #fefce8 0%, #f5efe6 100%)',
    tone: 'light',
  },
  {
    id: 'mesh-carbon',
    name: 'Karbon',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 50% 0%, rgba(148,163,184,0.16) 0px, transparent 55%), linear-gradient(180deg, #0b0d12 0%, #161a24 100%)',
    tone: 'dark',
  },
  {
    id: 'mesh-crimson',
    name: 'Karmínový stín',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 82% 20%, rgba(220,38,38,0.38) 0px, transparent 50%), radial-gradient(at 18% 82%, rgba(153,27,27,0.36) 0px, transparent 54%), linear-gradient(170deg, #140709 0%, #240d11 100%)',
    tone: 'dark',
  },
  {
    id: 'mesh-graphite-blue',
    name: 'Ocelová modř',
    author: 'Raven Gradients',
    category: 'gradient',
    kind: 'gradient',
    cssBackground:
      'radial-gradient(at 20% 20%, rgba(100,116,139,0.42) 0px, transparent 52%), radial-gradient(at 80% 82%, rgba(51,65,85,0.5) 0px, transparent 56%), linear-gradient(160deg, #0f172a 0%, #1e293b 100%)',
    tone: 'dark',
  },

  // --- Studio Solid Colors & Minimal ---
  {
    id: 'minimal',
    name: 'Čistý minimal',
    author: 'Raven Studio',
    category: 'solid',
    kind: 'minimal',
    cssBackground: 'linear-gradient(180deg, #0c1018 0%, #131823 100%)',
    tone: 'dark',
  },
  {
    id: 'solid-obsidian',
    name: 'Obsidián',
    author: 'Raven Solids',
    category: 'solid',
    kind: 'solid',
    cssBackground: '#0d1016',
    tone: 'dark',
  },
  {
    id: 'solid-midnight',
    name: 'Půlnoční modř',
    author: 'Raven Solids',
    category: 'solid',
    kind: 'solid',
    cssBackground: '#10182b',
    tone: 'dark',
  },
  {
    id: 'solid-graphite',
    name: 'Grafitová',
    author: 'Raven Solids',
    category: 'solid',
    kind: 'solid',
    cssBackground: '#1f232c',
    tone: 'dark',
  },
  {
    id: 'solid-slate',
    name: 'Břidlice',
    author: 'Raven Solids',
    category: 'solid',
    kind: 'solid',
    cssBackground: '#293548',
    tone: 'dark',
  },
  {
    id: 'solid-forest',
    name: 'Borovicová',
    author: 'Raven Solids',
    category: 'solid',
    kind: 'solid',
    cssBackground: '#112922',
    tone: 'dark',
  },
  {
    id: 'solid-burgundy',
    name: 'Vínová',
    author: 'Raven Solids',
    category: 'solid',
    kind: 'solid',
    cssBackground: '#2c131d',
    tone: 'dark',
  },
  {
    id: 'solid-indigo',
    name: 'Tmavé indigo',
    author: 'Raven Solids',
    category: 'solid',
    kind: 'solid',
    cssBackground: '#1a1b3a',
    tone: 'dark',
  },
  {
    id: 'solid-paper',
    name: 'Teplý papír',
    author: 'Raven Solids',
    category: 'solid',
    kind: 'solid',
    cssBackground: '#f5f2eb',
    tone: 'light',
  },
  {
    id: 'solid-mist',
    name: 'Světlá mlha',
    author: 'Raven Solids',
    category: 'solid',
    kind: 'solid',
    cssBackground: '#eef2f6',
    tone: 'light',
  },
  {
    id: 'solid-sky',
    name: 'Ledově modrá',
    author: 'Raven Solids',
    category: 'solid',
    kind: 'solid',
    cssBackground: '#e6effa',
    tone: 'light',
  },
  {
    id: 'solid-sage',
    name: 'Šalvěj',
    author: 'Raven Solids',
    category: 'solid',
    kind: 'solid',
    cssBackground: '#e4ede6',
    tone: 'light',
  },
];

export function getWallpaperById(id: string): WallpaperCatalogItem {
  return WALLPAPER_CATALOG.find((item) => item.id === id) ?? WALLPAPER_CATALOG[0];
}

export interface WallpaperItem extends WallpaperCatalogItem {
  subtitle: string;
  isDarkSurface: boolean;
}

export const WALLPAPER_CATEGORY_LABELS = WALLPAPER_CATEGORIES;

export const WALLPAPER_LIBRARY: WallpaperItem[] = WALLPAPER_CATALOG.map((item) => ({
  ...item,
  subtitle: item.author,
  isDarkSurface: item.tone === 'dark',
}));

export function findWallpaperById(id: string): WallpaperItem {
  return WALLPAPER_LIBRARY.find((item) => item.id === id) ?? WALLPAPER_LIBRARY[0];
}
