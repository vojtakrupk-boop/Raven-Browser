import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * Original Raven app icon family: cohesive rounded-squircle tiles with
 * a distinct slate/indigo/teal/amber/coral/violet/emerald palette and clean
 * geometric white glyphs — crafted specifically for Raven (zero Google lookalikes).
 */

export function AppSearchIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvSearchBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvSearchBg)" />
      <circle cx="11" cy="11" r="4.4" stroke="#FFFFFF" strokeWidth="2.1" />
      <path d="M14.3 14.3L17.4 17.4" stroke="#7DD3FC" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="11" cy="11" r="1.4" fill="#7DD3FC" />
    </svg>
  );
}

export function AppMailIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvMailBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvMailBg)" />
      <rect x="5" y="7" width="14" height="10" rx="2" fill="#FFFFFF" fillOpacity="0.96" />
      <path
        d="M6.2 8.2L12 12.6L17.8 8.2"
        stroke="#0284C7"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="17.8" cy="7.2" r="2.2" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
    </svg>
  );
}

export function AppNewsIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvNewsBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C2410C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvNewsBg)" />
      <rect x="5.4" y="6" width="13.2" height="4.4" rx="1.2" fill="#FFFFFF" fillOpacity="0.96" />
      <rect x="5.4" y="12.2" width="5.8" height="5.8" rx="1.2" fill="#FDBA74" />
      <rect x="12.6" y="12.5" width="6" height="1.8" rx="0.9" fill="#FFFFFF" fillOpacity="0.92" />
      <rect x="12.6" y="15.8" width="4.4" height="1.8" rx="0.9" fill="#FFFFFF" fillOpacity="0.72" />
    </svg>
  );
}

export function AppAiIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvAiBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="55%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#0891B2" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvAiBg)" />
      {/* Stylized Raven wing / prism silhouette */}
      <path
        d="M17.8 6.4C13.6 6.7 9.6 8.8 7.1 12.2L6.2 17.6L11.6 16.7C15 14.2 17.1 10.5 17.8 6.4Z"
        fill="#FFFFFF"
        fillOpacity="0.95"
      />
      <path
        d="M6.4 17.4L12.6 11.4"
        stroke="#0F172A"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="15.2" cy="8.9" r="1.1" fill="#22D3EE" />
    </svg>
  );
}

export function AppWeatherIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvWeatherBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0369A1" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvWeatherBg)" />
      <circle cx="14.6" cy="9.2" r="3.4" fill="#FDE047" />
      <path
        d="M7.5 17.2H15.8C17.24 17.2 18.4 16.06 18.4 14.65C18.4 13.34 17.4 12.27 16.12 12.12C15.68 10.58 14.27 9.45 12.6 9.45C10.58 9.45 8.95 11.08 8.95 13.1C7.68 13.28 6.7 14.37 6.7 15.69C6.7 16.52 7.06 17.2 7.5 17.2Z"
        fill="#FFFFFF"
        fillOpacity="0.96"
      />
    </svg>
  );
}

export function AppCalendarIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvCalBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BE123C" />
          <stop offset="100%" stopColor="#F43F5E" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvCalBg)" />
      <rect x="5.5" y="6.8" width="13" height="11.4" rx="2.2" fill="#FFFFFF" fillOpacity="0.96" />
      <rect x="5.5" y="6.8" width="13" height="3.2" rx="1.6" fill="#9F1239" />
      <rect x="8.2" y="5" width="1.8" height="3.2" rx="0.9" fill="#FFFFFF" />
      <rect x="14" y="5" width="1.8" height="3.2" rx="0.9" fill="#FFFFFF" />
      <circle cx="9.2" cy="12.8" r="1.05" fill="#CBD5E1" />
      <circle cx="12" cy="12.8" r="1.05" fill="#CBD5E1" />
      <circle cx="14.8" cy="12.8" r="1.05" fill="#F43F5E" />
      <circle cx="9.2" cy="15.6" r="1.05" fill="#F43F5E" />
      <circle cx="12" cy="15.6" r="1.05" fill="#CBD5E1" />
    </svg>
  );
}

export function AppDriveIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvDriveBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4338CA" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvDriveBg)" />
      {/* Minimal vault layers */}
      <path
        d="M6.2 9.6L12 6.4L17.8 9.6L12 12.8L6.2 9.6Z"
        fill="#FFFFFF"
        fillOpacity="0.96"
      />
      <path
        d="M6.2 12.7L12 15.9L17.8 12.7"
        stroke="#C7D2FE"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.2 15.7L12 18.8L17.8 15.7"
        stroke="#A5B4FC"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AppTranslateIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvTransBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#14B8A6" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvTransBg)" />
      <rect x="5" y="6" width="9.5" height="7" rx="2" fill="#FFFFFF" fillOpacity="0.95" />
      <rect x="9.5" y="11" width="9.5" height="7" rx="2" fill="#99F6E4" />
      <path d="M8 9.5H11.5" stroke="#0F766E" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M12.7 14.5H15.8M14.7 13.1L16.1 14.5L14.7 15.9"
        stroke="#115E59"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AppBookmarksIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvBookBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvBookBg)" />
      <path
        d="M7.8 6.4C7.8 5.85 8.25 5.4 8.8 5.4H15.2C15.75 5.4 16.2 5.85 16.2 6.4V18.4L12 15.4L7.8 18.4V6.4Z"
        fill="#FFFFFF"
        fillOpacity="0.96"
      />
      <circle cx="12" cy="10.2" r="1.5" fill="#F59E0B" />
    </svg>
  );
}

export function AppHistoryIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvHistBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvHistBg)" />
      <path
        d="M6.8 12A5.2 5.2 0 1 0 8.5 8.1"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M6.7 6.5V9.2H9.4" stroke="#E2E8F0" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 9.4V12.2L14 13.5" stroke="#7DD3FC" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AppDownloadsIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvDownBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#047857" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvDownBg)" />
      <path d="M12 6.2V14.2" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M8.5 11L12 14.5L15.5 11"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M7.2 17.5H16.8" stroke="#A7F3D0" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function AppSettingsIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvSetBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvSetBg)" />
      <path d="M6.5 9H17.5" stroke="#94A3B8" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M6.5 15H17.5" stroke="#94A3B8" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="10" cy="9" r="2.2" fill="#FFFFFF" />
      <circle cx="14.5" cy="15" r="2.2" fill="#38BDF8" />
    </svg>
  );
}

export function AppExtensionsIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvExtBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvExtBg)" />
      <rect x="6" y="6" width="5.2" height="5.2" rx="1.4" fill="#FFFFFF" fillOpacity="0.96" />
      <rect x="12.8" y="6" width="5.2" height="5.2" rx="2.6" fill="#DDD6FE" />
      <rect x="6" y="12.8" width="5.2" height="5.2" rx="1.4" fill="#C4B5FD" />
      <rect x="12.8" y="12.8" width="5.2" height="5.2" rx="1.4" fill="#FFFFFF" fillOpacity="0.96" />
    </svg>
  );
}

export function AppFocusIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvFocusBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9D174D" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvFocusBg)" />
      <circle cx="12" cy="12" r="5.6" stroke="#FFFFFF" strokeWidth="1.9" strokeOpacity="0.92" />
      <circle cx="12" cy="12" r="2.3" fill="#FBCFE8" />
    </svg>
  );
}

export function AppNotesIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvNotesBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvNotesBg)" />
      <rect x="6" y="5.5" width="12" height="13" rx="2.2" fill="#FFFFFF" fillOpacity="0.96" />
      <rect x="8.3" y="9" width="7.4" height="1.6" rx="0.8" fill="#D97706" />
      <rect x="8.3" y="12.2" width="5.4" height="1.6" rx="0.8" fill="#F59E0B" />
      <rect x="8.3" y="15.2" width="6.2" height="1.4" rx="0.7" fill="#FCD34D" />
    </svg>
  );
}

export function AppBoardIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvBoardBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvBoardBg)" />
      <path
        d="M6.5 16.5C8.5 12 10.5 14 12.5 10.5C13.8 8.3 15.8 7.5 17.5 7.5"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="17.2" cy="7.5" r="1.7" fill="#FDE047" />
      <circle cx="6.8" cy="16.2" r="1.4" fill="#FFFFFF" />
    </svg>
  );
}

export function AppMapsIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvMapsBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvMapsBg)" />
      <path
        d="M12 5.6C9.5 5.6 7.5 7.5 7.5 10C7.5 13.4 12 18.4 12 18.4C12 18.4 16.5 13.4 16.5 10C16.5 7.5 14.5 5.6 12 5.6Z"
        fill="#FFFFFF"
        fillOpacity="0.96"
      />
      <circle cx="12" cy="9.9" r="2.1" fill="#059669" />
    </svg>
  );
}

export function AppCalcIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvCalcBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvCalcBg)" />
      <rect x="6" y="5.5" width="12" height="4.2" rx="1.2" fill="#FFFFFF" fillOpacity="0.96" />
      <circle cx="8" cy="13" r="1.4" fill="#BFDBFE" />
      <circle cx="12" cy="13" r="1.4" fill="#BFDBFE" />
      <circle cx="16" cy="13" r="1.4" fill="#FDE047" />
      <circle cx="8" cy="16.8" r="1.4" fill="#BFDBFE" />
      <circle cx="12" cy="16.8" r="1.4" fill="#BFDBFE" />
      <circle cx="16" cy="16.8" r="1.4" fill="#FFFFFF" />
    </svg>
  );
}

export function AppClockIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rvClockBg" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0EA5E9" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="6.2" fill="url(#rvClockBg)" />
      <circle cx="12" cy="12" r="5.8" stroke="#FFFFFF" strokeWidth="1.9" />
      <path d="M12 8.7V12L14.4 13.5" stroke="#7DD3FC" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export type RavenAppIconId =
  | 'search'
  | 'mail'
  | 'news'
  | 'ai'
  | 'weather'
  | 'calendar'
  | 'drive'
  | 'translate'
  | 'bookmarks'
  | 'history'
  | 'downloads'
  | 'settings'
  | 'extensions'
  | 'focus'
  | 'notes'
  | 'board'
  | 'maps'
  | 'calc'
  | 'clock';

export function RavenAppIcon({ id, className = 'w-6 h-6' }: { id: RavenAppIconId; className?: string }) {
  switch (id) {
    case 'search':
      return <AppSearchIcon className={className} />;
    case 'mail':
      return <AppMailIcon className={className} />;
    case 'news':
      return <AppNewsIcon className={className} />;
    case 'ai':
      return <AppAiIcon className={className} />;
    case 'weather':
      return <AppWeatherIcon className={className} />;
    case 'calendar':
      return <AppCalendarIcon className={className} />;
    case 'drive':
      return <AppDriveIcon className={className} />;
    case 'translate':
      return <AppTranslateIcon className={className} />;
    case 'bookmarks':
      return <AppBookmarksIcon className={className} />;
    case 'history':
      return <AppHistoryIcon className={className} />;
    case 'downloads':
      return <AppDownloadsIcon className={className} />;
    case 'settings':
      return <AppSettingsIcon className={className} />;
    case 'extensions':
      return <AppExtensionsIcon className={className} />;
    case 'focus':
      return <AppFocusIcon className={className} />;
    case 'notes':
      return <AppNotesIcon className={className} />;
    case 'board':
      return <AppBoardIcon className={className} />;
    case 'maps':
      return <AppMapsIcon className={className} />;
    case 'calc':
      return <AppCalcIcon className={className} />;
    case 'clock':
      return <AppClockIcon className={className} />;
    default:
      return <AppSearchIcon className={className} />;
  }
}
