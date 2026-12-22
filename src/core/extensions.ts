import type { InstalledExtension } from './types';

export interface CuratedExtension {
  id: string;
  name: string;
  category: 'Soukromí' | 'Vzhled' | 'Hesla' | 'Video' | 'Překlad' | 'Psaní';
  description: string;
  badge: string;
  accent: string;
  storeUrl: string;
}

const EXTENSION_ID_REGEX = /^[a-p]{32}$/;

export function isValidExtensionId(id: string): boolean {
  return EXTENSION_ID_REGEX.test(id.trim().toLowerCase());
}

/**
 * Extracts a 32-character Chrome Web Store extension ID (a-p) from either
 * a raw extension ID or a full Chrome Web Store URL.
 */
export function parseChromeExtensionId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (isValidExtensionId(lower)) {
    return lower;
  }

  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(withProto);
    const host = url.hostname.toLowerCase();
    const isCwsHost =
      host === 'chromewebstore.google.com' ||
      host === 'chrome.google.com' ||
      host.endsWith('.chromewebstore.google.com');

    if (isCwsHost) {
      const segments = url.pathname.split('/').filter(Boolean);
      for (let i = segments.length - 1; i >= 0; i -= 1) {
        const seg = segments[i].toLowerCase();
        if (isValidExtensionId(seg)) return seg;
      }
      const idParam = url.searchParams.get('id')?.toLowerCase();
      if (idParam && isValidExtensionId(idParam)) return idParam;
    }
  } catch {
    // Fallback regex scan below
  }

  const match = lower.match(/(?:^|\/|[?&=])([a-p]{32})(?:$|\/|[?&#])/);
  return match ? match[1] : null;
}

export function buildChromeWebStoreUrl(id: string): string {
  const clean = id.trim().toLowerCase();
  return `https://chromewebstore.google.com/detail/${clean}`;
}

export function buildCrxDownloadUrl(id: string, chromeVersion = '132.0.0.0'): string {
  const clean = id.trim().toLowerCase();
  return (
    `https://clients2.google.com/service/update2/crx?response=redirect` +
    `&prodversion=${encodeURIComponent(chromeVersion)}` +
    `&acceptformat=crx2,crx3` +
    `&x=id%3D${encodeURIComponent(clean)}%26uc`
  );
}

export function normalizeInstalledExtension(raw: Partial<InstalledExtension>): InstalledExtension | null {
  const id = typeof raw.id === 'string' ? raw.id.trim().toLowerCase() : '';
  if (!isValidExtensionId(id)) return null;
  return {
    id,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : `Rozšíření ${id.slice(0, 6)}`,
    version: typeof raw.version === 'string' && raw.version.trim() ? raw.version.trim() : '1.0',
    description: typeof raw.description === 'string' ? raw.description.trim() : '',
    enabled: raw.enabled !== false,
    installedAt: typeof raw.installedAt === 'number' && Number.isFinite(raw.installedAt) ? raw.installedAt : Date.now(),
    storeUrl: typeof raw.storeUrl === 'string' && raw.storeUrl.trim() ? raw.storeUrl.trim() : buildChromeWebStoreUrl(id),
    source: raw.source === 'native' ? 'native' : 'catalog',
  };
}

export const CURATED_CHROME_EXTENSIONS: CuratedExtension[] = [
  {
    id: 'ddkjiahejlhfcafbddmgiahcphecmpfh',
    name: 'uBlock Origin Lite',
    category: 'Soukromí',
    description: 'Lehký a rychlý blokátor reklam a trackerů bez zpomalení prohlížeče.',
    badge: 'MV3',
    accent: '#dc2626',
    storeUrl: buildChromeWebStoreUrl('ddkjiahejlhfcafbddmgiahcphecmpfh'),
  },
  {
    id: 'eimadpbcbfnmbkopoojfekhnkhdbieeh',
    name: 'Dark Reader',
    category: 'Vzhled',
    description: 'Inteligentní tmavý režim pro všechny weby s nastavením jasu a kontrastu.',
    badge: 'Tmavý režim',
    accent: '#312e81',
    storeUrl: buildChromeWebStoreUrl('eimadpbcbfnmbkopoojfekhnkhdbieeh'),
  },
  {
    id: 'nngceckbapebfimnlniiiahkandclblb',
    name: 'Bitwarden',
    category: 'Hesla',
    description: 'Otevřený správce hesel s automatickým vyplňováním a šifrovanou synchronizací.',
    badge: 'Bezpečnost',
    accent: '#175ddc',
    storeUrl: buildChromeWebStoreUrl('nngceckbapebfimnlniiiahkandclblb'),
  },
  {
    id: 'mnjggcdmjocbbbhaepdhchncahnbgone',
    name: 'SponsorBlock',
    category: 'Video',
    description: 'Automaticky přeskakuje sponzorované pasáže a znělky ve videích na YouTube.',
    badge: 'YouTube',
    accent: '#ef4444',
    storeUrl: buildChromeWebStoreUrl('mnjggcdmjocbbbhaepdhchncahnbgone'),
  },
  {
    id: 'pkehgijcmpdhfbdbbnkijodmdjhbjlgp',
    name: 'Privacy Badger',
    category: 'Soukromí',
    description: 'Automaticky se učí blokovat neviditelné sledovací prvky napříč weby.',
    badge: 'EFF',
    accent: '#f59e0b',
    storeUrl: buildChromeWebStoreUrl('pkehgijcmpdhfbdbbnkijodmdjhbjlgp'),
  },
  {
    id: 'cofdbpoegempjloogbagkncekinflcnj',
    name: 'DeepL Translate',
    category: 'Překlad',
    description: 'Přesný překlad označeného textu a celých stránek přímo na webu.',
    badge: 'Překlad',
    accent: '#0f2b46',
    storeUrl: buildChromeWebStoreUrl('cofdbpoegempjloogbagkncekinflcnj'),
  },
  {
    id: 'oldceeleldhonbafppcapldpdifcinji',
    name: 'LanguageTool',
    category: 'Psaní',
    description: 'Kontrola pravopisu, gramatiky a stylu pro češtinu i desítky dalších jazyků.',
    badge: 'Čeština',
    accent: '#0f5bd8',
    storeUrl: buildChromeWebStoreUrl('oldceeleldhonbafppcapldpdifcinji'),
  },
  {
    id: 'gebbhagfogifgggkldgodflihgfeippi',
    name: 'Return YouTube Dislike',
    category: 'Video',
    description: 'Zobrazuje počet palců dolů u videí na YouTube podle komunitních dat.',
    badge: 'YouTube',
    accent: '#cc0000',
    storeUrl: buildChromeWebStoreUrl('gebbhagfogifgggkldgodflihgfeippi'),
  },
  {
    id: 'clngdbkpkpeebahjckkjfobafhncgmne',
    name: 'Stylus',
    category: 'Vzhled',
    description: 'Správce vlastních CSS stylů pro změnu barev a vzhledu oblíbených webů.',
    badge: 'Motivy',
    accent: '#008b8b',
    storeUrl: buildChromeWebStoreUrl('clngdbkpkpeebahjckkjfobafhncgmne'),
  },
  {
    id: 'omkfmpieigblcllmkgbflkikinpkodlk',
    name: 'enhanced-h264ify',
    category: 'Video',
    description: 'Umožňuje vybrat kodek na YouTube (H.264 / VP9 / AV1) pro hladší přehrávání a nižší spotřebu.',
    badge: 'Výkon',
    accent: '#2563eb',
    storeUrl: buildChromeWebStoreUrl('omkfmpieigblcllmkgbflkikinpkodlk'),
  },
];
