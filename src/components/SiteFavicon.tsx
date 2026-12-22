import { useEffect, useState } from 'react';
import { formatDomain, isInternalRavenUrl } from '../core/urlUtils';
import { RavenAppIcon, type RavenAppIconId } from './AppIcons';

interface SiteFaviconProps {
  url: string;
  label?: string;
  size?: number;
  className?: string;
  rounded?: 'full' | 'md' | 'sm' | 'squircle';
  /** Adds subtle light backing so dark-ink brand icons stay crisp in dark mode */
  plate?: boolean;
}

const MONOGRAM_PALETTES = [
  'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
  'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
  'linear-gradient(135deg, #EA580C 0%, #C2410C 100%)',
  'linear-gradient(135deg, #4F46E5 0%, #4338CA 100%)',
  'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)',
  'linear-gradient(135deg, #DB2777 0%, #BE185D 100%)',
  'linear-gradient(135deg, #059669 0%, #047857 100%)',
  'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
  'linear-gradient(135deg, #475569 0%, #334155 100%)',
];

export function getMonogramGradient(seed: string): string {
  let hash = 0;
  const s = (seed || 'Raven').toLowerCase();
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return MONOGRAM_PALETTES[hash % MONOGRAM_PALETTES.length];
}

export function getMonogramInitial(label?: string, rawUrl?: string): string {
  const cleanLabel = (label || '').trim();
  if (cleanLabel) {
    return cleanLabel[0].toUpperCase();
  }
  const domain = formatDomain(rawUrl || '').replace(/^www\./, '');
  if (domain) return domain[0].toUpperCase();
  return 'R';
}

export function resolveRavenIconId(rawUrl: string): RavenAppIconId | null {
  const u = (rawUrl || '').toLowerCase();
  if (!isInternalRavenUrl(u)) return null;
  if (u.startsWith('raven://news')) return 'news';
  if (u.startsWith('raven://ai')) return 'ai';
  if (u.startsWith('raven://weather')) return 'weather';
  if (u.startsWith('raven://translate')) return 'translate';
  if (u.startsWith('raven://calendar')) return 'calendar';
  if (u.startsWith('raven://drive')) return 'drive';
  if (u.startsWith('raven://mail')) return 'mail';
  if (u.startsWith('raven://notes')) return 'notes';
  if (u.startsWith('raven://focus')) return 'focus';
  if (u.startsWith('raven://board')) return 'board';
  if (u.startsWith('raven://maps')) return 'maps';
  if (u.startsWith('raven://calc')) return 'calc';
  if (u.startsWith('raven://clock')) return 'clock';
  if (u.includes('section=bookmarks')) return 'bookmarks';
  if (u.includes('section=history')) return 'history';
  if (u.includes('section=downloads')) return 'downloads';
  if (u.includes('section=extensions')) return 'extensions';
  if (u.startsWith('raven://settings')) return 'settings';
  return 'search';
}

export function extractFaviconHost(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (!u.hostname || !u.hostname.includes('.')) return null;
    return u.hostname.toLowerCase();
  } catch {
    return null;
  }
}

export function normalizeGoogleFaviconSize(size: number): 64 | 128 {
  return size >= 20 ? 128 : 64;
}

export function getFaviconCandidates(rawUrl: string, size = 128): string[] {
  const host = extractFaviconHost(rawUrl);
  if (!host) return [];
  let origin = '';
  try {
    origin = new URL(rawUrl).origin;
  } catch {
    origin = `https://${host}`;
  }
  const s2Size = size <= 64 ? 64 : 128;
  return [
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=${s2Size}`,
    `https://icons.duckduckgo.com/ip3/${encodeURIComponent(host)}.ico`,
    `${origin}/favicon.ico`,
  ];
}

export function getFaviconUrl(rawUrl: string, size = 128): string | null {
  return getFaviconCandidates(rawUrl, size)[0] || null;
}

export function SiteFavicon({
  url,
  label,
  size = 18,
  className = '',
  rounded = 'squircle',
  plate = false,
}: SiteFaviconProps) {
  const [candidateIdx, setCandidateIdx] = useState(0);
  const candidatesKey = url;

  useEffect(() => {
    setCandidateIdx(0);
  }, [candidatesKey]);

  const ravenIconId = resolveRavenIconId(url);
  if (ravenIconId) {
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center shrink-0 ${className}`}
        aria-hidden="true"
      >
        <RavenAppIcon id={ravenIconId} className="w-full h-full" />
      </span>
    );
  }

  // Always request 128px from Google s2 because non-standard sizes (e.g. 36/44/56/60)
  // cause s2/favicons to return blurry 16x16 bitmaps.
  const candidates = getFaviconCandidates(url, 128);
  const src = candidates[candidateIdx] || null;
  const domain = formatDomain(url).replace(/^www\./, '');
  const initial = getMonogramInitial(label, url);
  const gradient = getMonogramGradient(label || domain || url);

  const radiusClass =
    rounded === 'full'
      ? 'rounded-full'
      : rounded === 'squircle'
        ? 'rounded-[28%]'
        : rounded === 'md'
          ? 'rounded-md'
          : 'rounded-sm';

  if (!src) {
    return (
      <span
        style={{
          width: size,
          height: size,
          fontSize: Math.max(10, Math.round(size * 0.48)),
          background: gradient,
        }}
        className={`inline-flex items-center justify-center shrink-0 font-semibold text-white shadow-xs select-none ${radiusClass} ${className}`}
        aria-hidden="true"
      >
        {initial}
      </span>
    );
  }

  const handleLoadError = () => {
    setCandidateIdx((prev) => prev + 1);
  };

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    // If a larger icon tile gets a tiny 16x16 placeholder bitmap, try next source / monogram.
    if (size >= 24 && img.naturalWidth > 0 && img.naturalWidth <= 16 && img.naturalHeight <= 16) {
      setCandidateIdx((prev) => prev + 1);
    }
  };

  if (plate) {
    const imgPx = Math.max(12, Math.round(size * 0.68));
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center shrink-0 bg-white dark:bg-[#F1F3F4] border border-[#DADCE0]/70 dark:border-white/15 overflow-hidden ${radiusClass} ${className}`}
        aria-hidden="true"
      >
        <img
          src={src}
          alt=""
          width={imgPx}
          height={imgPx}
          style={{ width: imgPx, height: imgPx }}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={handleLoad}
          onError={handleLoadError}
          className="object-contain"
        />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={handleLoad}
      onError={handleLoadError}
      className={`shrink-0 object-contain ${radiusClass} ${className}`}
      aria-hidden="true"
    />
  );
}
