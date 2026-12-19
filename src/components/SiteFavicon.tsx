import { useState } from 'react';
import { formatDomain } from '../core/urlUtils';

interface SiteFaviconProps {
  url: string;
  size?: number;
  className?: string;
  rounded?: 'full' | 'md' | 'sm';
  /** Adds subtle light backing so dark-ink brand icons stay crisp in dark mode */
  plate?: boolean;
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

export function getFaviconUrl(rawUrl: string, size = 64): string | null {
  const host = extractFaviconHost(rawUrl);
  if (!host) return null;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=${size}`;
}

export function SiteFavicon({
  url,
  size = 18,
  className = '',
  rounded = 'full',
  plate = false,
}: SiteFaviconProps) {
  const [failed, setFailed] = useState(false);
  const src = getFaviconUrl(url, Math.max(32, size * 2));
  const domain = formatDomain(url).replace(/^www\./, '');
  const initial = (domain.includes('wikipedia') ? 'W' : domain[0] || 'R').toUpperCase();

  const radiusClass =
    rounded === 'full' ? 'rounded-full' : rounded === 'md' ? 'rounded-md' : 'rounded-sm';

  if (!src || failed) {
    return (
      <span
        style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.52)) }}
        className={`inline-flex items-center justify-center shrink-0 font-semibold bg-[#E8F0FE] dark:bg-[#303134] text-[#1A73E8] dark:text-[#8AB4F8] border border-[#DADCE0]/60 dark:border-[#3C4043] select-none ${radiusClass} ${className}`}
        aria-hidden="true"
      >
        {initial}
      </span>
    );
  }

  if (plate) {
    const imgPx = Math.max(12, Math.round(size * 0.64));
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center shrink-0 bg-white dark:bg-[#F1F3F4] border border-[#DADCE0]/80 dark:border-white/15 overflow-hidden ${radiusClass} ${className}`}
        aria-hidden="true"
      >
        <img
          src={src}
          alt=""
          width={imgPx}
          height={imgPx}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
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
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`shrink-0 object-contain ${radiusClass} ${className}`}
      aria-hidden="true"
    />
  );
}
