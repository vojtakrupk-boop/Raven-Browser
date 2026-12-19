import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * Crisp Google-Workspace-inspired geometric multi-color SVG icons
 * for Raven's built-in apps.
 */
export function AppSearchIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M11 4a7 7 0 0 1 6.72 5.05"
        stroke="#EA4335"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M4.28 9.05A7 7 0 0 1 11 4"
        stroke="#FBBC04"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M11 18a7 7 0 0 1-6.72-8.95"
        stroke="#34A853"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M17.72 9.05A7 7 0 0 1 11 18"
        stroke="#4285F4"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M16.2 16.2L20.5 20.5"
        stroke="#4285F4"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AppMailIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M2.5 7.2V17.5C2.5 18.33 3.17 19 4 19H6.2V10.6L2.5 7.2Z" fill="#4285F4" />
      <path d="M21.5 7.2V17.5C21.5 18.33 20.83 19 20 19H17.8V10.6L21.5 7.2Z" fill="#34A853" />
      <path d="M17.8 10.6V6.4L12 10.8L6.2 6.4V10.6L12 15L17.8 10.6Z" fill="#EA4335" />
      <path
        d="M17.8 6.4L20.1 4.68C20.89 4.09 22 4.65 22 5.64V7.2L17.8 10.6V6.4Z"
        fill="#FBBC04"
      />
      <path
        d="M6.2 6.4L3.9 4.68C3.11 4.09 2 4.65 2 5.64V7.2L6.2 10.6V6.4Z"
        fill="#C5221F"
      />
    </svg>
  );
}

export function AppNewsIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="3.5" width="16" height="12" rx="2" fill="#1A73E8" />
      <rect x="2.2" y="7" width="19.6" height="13.5" rx="2.2" fill="#34A853" />
      <path d="M2.2 11.5L21.8 11.5V18.3C21.8 19.52 20.82 20.5 19.6 20.5H4.4C3.18 20.5 2.2 19.52 2.2 18.3V11.5Z" fill="#F1F3F4" />
      <rect x="5" y="13.6" width="6.2" height="4.4" rx="0.9" fill="#EA4335" />
      <rect x="12.6" y="13.8" width="6.4" height="1.5" rx="0.75" fill="#4285F4" />
      <rect x="12.6" y="16.4" width="4.8" height="1.5" rx="0.75" fill="#FBBC04" />
      <rect x="7" y="5.6" width="10" height="1.8" rx="0.9" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
}

export function AppAiIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ravenAiGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="50%" stopColor="#9B72CB" />
          <stop offset="100%" stopColor="#D96570" />
        </linearGradient>
      </defs>
      <path
        d="M12 2.2C12.35 7.45 16.55 11.65 21.8 12C16.55 12.35 12.35 16.55 12 21.8C11.65 16.55 7.45 12.35 2.2 12C7.45 11.65 11.65 7.45 12 2.2Z"
        fill="url(#ravenAiGrad)"
      />
      <circle cx="18.6" cy="5.4" r="1.4" fill="#FBBC04" />
    </svg>
  );
}

export function AppWeatherIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="14.5" cy="9" r="5" fill="#FBBC04" />
      <path
        d="M7 19.2H16.6C18.75 19.2 20.5 17.48 20.5 15.35C20.5 13.38 19.01 11.76 17.1 11.53C16.45 9.21 14.32 7.5 11.8 7.5C8.76 7.5 6.3 9.96 6.3 13C4.48 13.28 3.1 14.84 3.1 16.72C3.1 18.09 4.21 19.2 5.58 19.2H7Z"
        fill="#4285F4"
      />
      <path
        d="M7 19.2H15.8C17.46 19.2 18.8 17.86 18.8 16.2C18.8 14.66 17.64 13.4 16.15 13.22C15.58 11.53 13.99 10.3 12.1 10.3C9.72 10.3 7.8 12.22 7.8 14.6C6.42 14.78 5.35 15.96 5.35 17.38C5.35 18.39 6.09 19.2 7 19.2Z"
        fill="#8AB4F8"
      />
    </svg>
  );
}

export function AppCalendarIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="17" rx="3" fill="#4285F4" />
      <rect x="3" y="8" width="18" height="13" rx="2" fill="#FFFFFF" />
      <path d="M17 17L21 17V18.5C21 19.88 19.88 21 18.5 21H17V17Z" fill="#34A853" />
      <path d="M3 17H7V21H5.5C4.12 21 3 19.88 3 18.5V17Z" fill="#188038" />
      <path d="M17 4H18.5C19.88 4 21 5.12 21 6.5V8H17V4Z" fill="#1967D2" />
      <rect x="17" y="8" width="4" height="9" fill="#FBBC04" />
      <rect x="7" y="17" width="10" height="4" fill="#EA4335" />
      <text
        x="12"
        y="15.4"
        textAnchor="middle"
        fill="#1A73E8"
        fontSize="8.2"
        fontWeight="700"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        31
      </text>
    </svg>
  );
}

export function AppDriveIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M8.7 3.8H15.3L21.5 14.5H14.9L8.7 3.8Z" fill="#FBBC04" />
      <path d="M2.5 14.5L8.7 3.8L12 9.5L5.8 20.2L2.5 14.5Z" fill="#0F9D58" />
      <path d="M5.8 20.2L9.1 14.5H21.5L18.2 20.2H5.8Z" fill="#4285F4" />
      <path d="M18.2 20.2L21.5 14.5H16.8L14.9 14.5L18.2 20.2Z" fill="#1967D2" />
    </svg>
  );
}

export function AppTranslateIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="8.5" y="7.5" width="12.5" height="13" rx="2.2" fill="#E8F0FE" stroke="#4285F4" strokeWidth="1.2" />
      <path d="M12.5 17.5L14.8 11.2L17.1 17.5" stroke="#1A73E8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.3 15.6H16.3" stroke="#1A73E8" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="3" y="3.5" width="12.5" height="13" rx="2.2" fill="#4285F4" />
      <path d="M6.3 7.8H12.2M9.25 6.2V7.8M10.7 7.8C10.3 10.2 8.7 12.1 6.6 13.1M7.7 9.8C8.6 11.2 10.1 12.3 11.8 12.9" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AppBookmarksIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M6 3.5C6 2.95 6.45 2.5 7 2.5H17C17.55 2.5 18 2.95 18 3.5V21L12 16.8L6 21V3.5Z" fill="#FBBC04" />
      <path d="M12 2.5H17C17.55 2.5 18 2.95 18 3.5V21L12 16.8V2.5Z" fill="#F29900" />
      <path d="M12 6.8L13.15 9.15L15.75 9.52L13.87 11.35L14.32 13.94L12 12.71L9.68 13.94L10.13 11.35L8.25 9.52L10.85 9.15L12 6.8Z" fill="#FFFFFF" />
    </svg>
  );
}

export function AppHistoryIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#34A853" />
      <circle cx="12" cy="12" r="6.3" fill="#FFFFFF" />
      <path d="M12 8V12.2L14.9 14" stroke="#188038" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.2 8.2L6.2 4.2L8.4 7.8L3.2 8.2Z" fill="#188038" />
    </svg>
  );
}

export function AppDownloadsIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill="#E8F0FE" />
      <path d="M12 5.8V14.8" stroke="#1A73E8" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M8 11.4L12 15.4L16 11.4" stroke="#1A73E8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 17.8H17" stroke="#34A853" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function AppSettingsIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#5F6368" />
      <circle cx="12" cy="12" r="5.8" fill="#E8EAED" />
      <circle cx="12" cy="12" r="3" fill="#4285F4" />
      <rect x="10.8" y="2" width="2.4" height="3.2" rx="0.8" fill="#5F6368" />
      <rect x="10.8" y="18.8" width="2.4" height="3.2" rx="0.8" fill="#5F6368" />
      <rect x="2" y="10.8" width="3.2" height="2.4" rx="0.8" fill="#5F6368" />
      <rect x="18.8" y="10.8" width="3.2" height="2.4" rx="0.8" fill="#5F6368" />
    </svg>
  );
}

export function AppExtensionsIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M9.5 4.2C9.5 2.98 10.48 2 11.7 2C12.92 2 13.9 2.98 13.9 4.2V5.5H17.5C18.33 5.5 19 6.17 19 7V10.6H20.3C21.52 10.6 22.5 11.58 22.5 12.8C22.5 14.02 21.52 15 20.3 15H19V19C19 19.83 18.33 20.5 17.5 20.5H13.5V19.1C13.5 17.88 12.52 16.9 11.3 16.9C10.08 16.9 9.1 17.88 9.1 19.1V20.5H5.5C4.67 20.5 4 19.83 4 19V15.4H5.3C6.52 15.4 7.5 14.42 7.5 13.2C7.5 11.98 6.52 11 5.3 11H4V7C4 6.17 4.67 5.5 5.5 5.5H9.5V4.2Z"
        fill="#4285F4"
      />
      <circle cx="11.7" cy="4.2" r="1.4" fill="#FBBC04" />
      <circle cx="20.2" cy="12.8" r="1.4" fill="#34A853" />
    </svg>
  );
}

export function AppFocusIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="13" r="8.2" fill="#EA4335" />
      <circle cx="12" cy="13" r="5.6" fill="#FFFFFF" />
      <path d="M12 13L12 9" stroke="#EA4335" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M12 13L15.1 14.4" stroke="#FBBC04" strokeWidth="1.9" strokeLinecap="round" />
      <rect x="9.5" y="2.2" width="5" height="2" rx="1" fill="#34A853" />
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
  | 'focus';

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
    default:
      return <AppSearchIcon className={className} />;
  }
}
